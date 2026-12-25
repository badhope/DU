/**
 * Agent harness：把模型调用做成可回退、可超时、可观测、可测试的一层。
 *
 * 这一层不关心 Mastra 的具体细节：候选模型由调用方包装成 `AdvisorCandidateRunner`，
 * 每个 runner 只需返回文本与工具调用摘要。好处是：
 *  - 单测可以用假 runner 稳定模拟超时、空返回、异常与回退成功；
 *  - 线上由 workflow 把 Mastra Agent 包装成 runner，harness 负责预算与状态记录；
 *  - 模型层任何失败都退回本地规则，绝不影响主报告。
 */

export type AttemptStatus = 'success' | 'timeout' | 'error' | 'empty'

export interface AdvisorRunOutput {
  text?: string | null
  /** 本次调用实际触发的工具名（只记名称，不记参数，避免泄露隐私） */
  toolCalls?: string[]
  toolErrors?: number
  steps?: number
  tokens?: number | null
}

export interface AdvisorCandidateRunner {
  /** 展示与记录用的模型标识，如 openai/glm-5.3-flash-BI */
  model: string
  run: (prompt: string, signal: AbortSignal) => Promise<AdvisorRunOutput>
}

export interface AdvisorAttempt {
  model: string
  status: AttemptStatus
  durationMs: number
  toolCalls: string[]
  toolErrors: number
  steps: number
  tokens: number | null
  /** 简明失败原因，不包含提示词或凭据 */
  error?: string
}

export interface AdvisorHarnessOptions {
  candidates: AdvisorCandidateRunner[]
  prompt: string
  /** 整次会诊补充（含所有回退尝试）的总预算 */
  totalTimeoutMs: number
  /** 单个模型一次尝试的时限 */
  attemptTimeoutMs: number
  now?: () => number
}

export interface AdvisorHarnessResult {
  agentNote: string | null
  mode: 'local' | 'mastra'
  model: string | null
  attempts: AdvisorAttempt[]
  /** 是否真的尝试过第二个及之后的候选模型 */
  fallbackUsed: boolean
  /** 配置了模型但全部失败，已降级回本地规则 */
  degraded: boolean
  toolCalls: string[]
  toolErrors: number
  steps: number
  tokens: number | null
  durationMs: number
  configuredModels: string[]
}

function sanitizeError(error: unknown): string {
  const raw = error instanceof Error ? `${error.name}: ${error.message}` : String(error ?? 'unknown error')
  return raw.replace(/\s+/g, ' ').trim().slice(0, 140)
}

function uniqueStrings(values: unknown[]): string[] {
  return [...new Set(values.filter((value): value is string => typeof value === 'string' && value.length > 0))]
}

function pickNumber(...values: unknown[]): number | null {
  for (const value of values) {
    if (typeof value === 'number' && Number.isFinite(value) && value >= 0) return Math.round(value)
  }
  return null
}

/**
 * 从 Mastra `agent.generate()` 返回值里提取工具与用量摘要。
 * Mastra 的 toolCalls / toolResults 是 chunk 数组，字段在 `payload` 下；这里做防御式读取，
 * 也兼容简化后的 `{ name }` 形状，便于未来升级 SDK 时不至于直接崩掉。
 */
export function summarizeAgentOutput(raw: unknown): AdvisorRunOutput {
  const obj = (raw ?? {}) as Record<string, unknown>
  const text = typeof obj.text === 'string' ? obj.text : ''
  const rawCalls = Array.isArray(obj.toolCalls) ? obj.toolCalls : []
  const callNames = rawCalls.map((entry) => {
    const item = (entry ?? {}) as Record<string, unknown>
    const payload = (item.payload ?? {}) as Record<string, unknown>
    return payload.toolName ?? payload.name ?? item.toolName ?? item.name
  })
  const rawResults = Array.isArray(obj.toolResults) ? obj.toolResults : []
  const toolErrors = rawResults.filter((entry) => {
    const item = (entry ?? {}) as Record<string, unknown>
    const payload = (item.payload ?? {}) as Record<string, unknown>
    return Boolean(payload.isError || payload.error || item.isError || item.error)
  }).length
  let steps = 0
  if (typeof obj.steps === 'number' && Number.isFinite(obj.steps)) steps = obj.steps
  else if (Array.isArray(obj.steps)) steps = obj.steps.length

  const usage = (obj.totalUsage ?? obj.usage ?? {}) as Record<string, unknown>
  const input = typeof usage.inputTokens === 'number' ? usage.inputTokens : typeof usage.promptTokens === 'number' ? usage.promptTokens : undefined
  const output = typeof usage.outputTokens === 'number' ? usage.outputTokens : typeof usage.completionTokens === 'number' ? usage.completionTokens : undefined
  const tokens = pickNumber(usage.totalTokens, input !== undefined && output !== undefined ? input + output : undefined, input, output)

  return {
    text,
    toolCalls: uniqueStrings(callNames),
    toolErrors,
    steps,
    tokens,
  }
}

function buildAttempt(
  model: string,
  status: AttemptStatus,
  startedAt: number,
  now: () => number,
  output?: AdvisorRunOutput,
  error?: string,
): AdvisorAttempt {
  return {
    model,
    status,
    durationMs: Math.max(0, now() - startedAt),
    toolCalls: uniqueStrings(output?.toolCalls ?? []),
    toolErrors: output?.toolErrors ?? 0,
    steps: output?.steps ?? 0,
    tokens: output?.tokens ?? null,
    ...(error ? { error } : {}),
  }
}

/**
 * 依次尝试候选模型，直到某个模型返回非空文本或用完总预算。
 * 绝不抛错：所有候选失败都返回本地模式与完整 attempts 记录。
 */
export async function runAdvisorHarness(options: AdvisorHarnessOptions): Promise<AdvisorHarnessResult> {
  const now = options.now ?? (() => Date.now())
  const startedAt = now()
  const deadline = startedAt + Math.max(0, options.totalTimeoutMs)
  const configuredModels = options.candidates.map((candidate) => candidate.model)
  const attempts: AdvisorAttempt[] = []

  if (!options.candidates.length) {
    return {
      agentNote: null,
      mode: 'local',
      model: null,
      attempts,
      fallbackUsed: false,
      degraded: false,
      toolCalls: [],
      toolErrors: 0,
      steps: 0,
      tokens: null,
      durationMs: Math.max(0, now() - startedAt),
      configuredModels,
    }
  }

  for (const candidate of options.candidates) {
    const remaining = deadline - now()
    if (remaining < 50) {
      attempts.push({
        model: candidate.model,
        status: 'timeout',
        durationMs: 0,
        toolCalls: [],
        toolErrors: 0,
        steps: 0,
        tokens: null,
        error: '会诊总预算已用尽',
      })
      continue
    }

    const attemptStarted = now()
    const limit = Math.max(50, Math.min(options.attemptTimeoutMs, remaining))
    const controller = new AbortController()
    let timer: ReturnType<typeof setTimeout> | undefined
    const timeoutSentinel = Symbol('timeout')
    const timeoutPromise = new Promise<typeof timeoutSentinel>((resolve) => {
      timer = setTimeout(() => {
        controller.abort()
        resolve(timeoutSentinel)
      }, limit)
    })

    try {
      const output = await Promise.race([candidate.run(options.prompt, controller.signal), timeoutPromise])
      if (output === timeoutSentinel || controller.signal.aborted) {
        attempts.push(buildAttempt(candidate.model, 'timeout', attemptStarted, now, undefined, `超过单次尝试时限（${limit}ms）`))
        continue
      }
      const text = typeof output?.text === 'string' ? output.text.trim() : ''
      if (!text) {
        attempts.push(buildAttempt(candidate.model, 'empty', attemptStarted, now, output, '模型返回空内容'))
        continue
      }
      const successAttempt = buildAttempt(candidate.model, 'success', attemptStarted, now, output)
      attempts.push(successAttempt)
      const fallbackUsed = attempts.length > 1
      return {
        agentNote: text.slice(0, 900),
        mode: 'mastra',
        model: candidate.model,
        attempts,
        fallbackUsed,
        degraded: false,
        toolCalls: successAttempt.toolCalls,
        toolErrors: successAttempt.toolErrors,
        steps: successAttempt.steps,
        tokens: successAttempt.tokens,
        durationMs: Math.max(0, now() - startedAt),
        configuredModels,
      }
    } catch (error) {
      const aborted = controller.signal.aborted || (error as { name?: string })?.name === 'AbortError'
      attempts.push(
        buildAttempt(
          candidate.model,
          aborted ? 'timeout' : 'error',
          attemptStarted,
          now,
          undefined,
          aborted ? `超过单次尝试时限（${limit}ms）` : sanitizeError(error),
        ),
      )
    } finally {
      if (timer) clearTimeout(timer)
    }
  }

  const lastAttempt = attempts[attempts.length - 1]
  return {
    agentNote: null,
    mode: 'local',
    model: null,
    attempts,
    fallbackUsed: attempts.length > 1,
    degraded: true,
    toolCalls: [],
    toolErrors: lastAttempt?.toolErrors ?? 0,
    steps: 0,
    tokens: null,
    durationMs: Math.max(0, now() - startedAt),
    configuredModels,
  }
}