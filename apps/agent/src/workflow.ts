import { randomUUID } from 'node:crypto'
import { createStep, createWorkflow } from '@mastra/core/workflows'
import { z } from 'zod'
import {
  SafetyBlockError,
  checkSafety,
  composeBlindMatch,
  isBlocking,
  passagesForPrompt,
  retrievePassages,
  type AskRequest,
  type MasterId,
  type ReadingDomain,
} from '@augur/core'
import {
  getAdvisorAgents,
  resolveAdvisorTimeoutMs,
  resolveAgentMaxSteps,
  resolveAttemptTimeoutMs,
} from './agents.ts'
import { runAdvisorHarness, summarizeAgentOutput, type AdvisorAttempt } from './harness.ts'
import { recordConsultRun } from './metrics.ts'

const DomainSchema = z.enum(['career', 'love', 'study', 'health', 'wealth', 'family', 'general'])
const MasterSchema = z.enum(['ziping', 'meihua', 'ziwei', 'qimen', 'liuren', 'xiangfa'])
const BirthSchema = z.object({
  date: z.string(),
  time: z.string(),
  gender: z.enum(['male', 'female', 'unknown']).default('unknown'),
  longitude: z.number().optional(),
})
const PassageSchema = z.object({
  book: z.string(),
  loc: z.string(),
  text: z.string(),
})

export const ConsultInputSchema = z.object({
  question: z.string().trim().min(2, '问题至少写两个字').max(600, '问题请控制在 600 字以内'),
  domain: DomainSchema.default('general'),
  birth: BirthSchema.optional(),
  askedAt: z.number().int().positive().optional(),
})
export type ConsultInput = z.infer<typeof ConsultInputSchema>

const RequestSchema = z.object({
  question: z.string(),
  domain: DomainSchema,
  birth: z
    .object({
      date: z.string(),
      time: z.string(),
      gender: z.enum(['male', 'female', 'unknown']).optional(),
      longitude: z.number().optional(),
    })
    .optional(),
  askedAt: z.number(),
})

const PreparedSchema = z.object({
  request: RequestSchema,
  masterA: MasterSchema,
  masterB: MasterSchema,
  passages: z.array(PassageSchema),
})

const ConsultedSchema = z.object({
  request: RequestSchema,
  masterA: MasterSchema,
  masterB: MasterSchema,
  passages: z.array(PassageSchema),
  match: z.any(),
})

const AttemptSchema = z.object({
  model: z.string(),
  status: z.enum(['success', 'timeout', 'error', 'empty']),
  durationMs: z.number(),
  toolCalls: z.array(z.string()),
  toolErrors: z.number(),
  steps: z.number(),
  tokens: z.number().nullable(),
  error: z.string().optional(),
})

const HarnessSchema = z.object({
  traceId: z.string(),
  durationMs: z.number(),
  configuredModels: z.array(z.string()),
  attempts: z.array(AttemptSchema),
  fallbackUsed: z.boolean(),
  degraded: z.boolean(),
  toolCalls: z.array(z.string()),
  toolErrors: z.number(),
  steps: z.number(),
  tokens: z.number().nullable(),
  passageCount: z.number(),
})

const WorkflowOutputSchema = z.object({
  match: z.any(),
  mode: z.enum(['local', 'mastra']),
  model: z.string().nullable(),
  passages: z.array(PassageSchema),
  agentNote: z.string().nullable(),
  harness: HarnessSchema,
})

interface WorkflowHarness {
  traceId: string
  durationMs: number
  configuredModels: string[]
  attempts: AdvisorAttempt[]
  fallbackUsed: boolean
  degraded: boolean
  toolCalls: string[]
  toolErrors: number
  steps: number
  tokens: number | null
  passageCount: number
}

interface WorkflowOutput {
  match: unknown
  mode: 'local' | 'mastra'
  model: string | null
  passages: Array<{ book: string; loc: string; text: string }>
  agentNote: string | null
  harness: WorkflowHarness
}

const DOMAIN_TERMS: Record<ReadingDomain, string> = {
  career: '事业',
  love: '婚姻',
  study: '学业',
  health: '养生',
  wealth: '财',
  family: '家庭',
  general: '变易',
}

async function safeRetrieve(question: string, domain: ReadingDomain, books: string[]) {
  try {
    const direct = await retrievePassages(question, books, 4)
    if (direct.length) return direct
    return await retrievePassages(DOMAIN_TERMS[domain], books, 4)
  } catch {
    return []
  }
}

const prepareStep = createStep({
  id: 'prepare-consult',
  description: '安全网关检查、选择两位不同门派的大师、检索可核对的古籍片段',
  inputSchema: ConsultInputSchema,
  outputSchema: PreparedSchema,
  execute: async ({ inputData }) => {
    const verdict = checkSafety(inputData.question)
    if (isBlocking(verdict)) {
      throw new SafetyBlockError(verdict.message ?? '该问题不适合用术数工具回答，请先照顾好自己的现实状况。', verdict.level)
    }
    const request: AskRequest = {
      question: inputData.question,
      domain: inputData.domain as ReadingDomain,
      ...(inputData.birth ? { birth: inputData.birth } : {}),
      askedAt: inputData.askedAt ?? Date.now(),
    }
    const masterA: MasterId = 'ziping'
    const masterB: MasterId = request.birth ? 'ziwei' : 'meihua'
    const books = request.birth ? ['滴天髓', '三命通会', '紫微斗数全书'] : ['梅花易数', '京氏易传', '滴天髓']
    const passages = await safeRetrieve(request.question, request.domain, books)
    return {
      request: {
        ...request,
        ...(request.birth ? { birth: request.birth } : {}),
      },
      masterA,
      masterB,
      passages,
    }
  },
})

const consultStep = createStep({
  id: 'compose-blind-match',
  description: '调用确定性内核排盘并分别生成两师本地规则回答',
  inputSchema: PreparedSchema,
  outputSchema: ConsultedSchema,
  execute: async ({ inputData }) => {
    const request: AskRequest = {
      question: inputData.request.question,
      domain: inputData.request.domain as ReadingDomain,
      ...(inputData.request.birth ? { birth: inputData.request.birth } : {}),
      askedAt: inputData.request.askedAt,
    }
    const match = await composeBlindMatch(request, [inputData.masterA as MasterId, inputData.masterB as MasterId])
    return {
      request: inputData.request,
      masterA: inputData.masterA,
      masterB: inputData.masterB,
      passages: inputData.passages,
      match,
    }
  },
})

const advisorStep = createStep({
  id: 'advisor-note',
  description: '通过模型回退链补充会诊整理，限制工具调用步数并记录 harness 观测；失败时保持本地结果',
  inputSchema: ConsultedSchema,
  outputSchema: WorkflowOutputSchema,
  execute: async ({ inputData }) => {
    const traceId = randomUUID()
    const startedAt = Date.now()
    const passages = inputData.passages
    const entries = getAdvisorAgents()
    const baseHarness: WorkflowHarness = {
      traceId,
      durationMs: 0,
      configuredModels: entries.map((entry) => entry.model),
      attempts: [],
      fallbackUsed: false,
      degraded: false,
      toolCalls: [],
      toolErrors: 0,
      steps: 0,
      tokens: null,
      passageCount: passages.length,
    }
    const base = {
      match: inputData.match,
      mode: 'local' as const,
      model: null as string | null,
      passages,
      agentNote: null as string | null,
      harness: baseHarness,
    }
    if (!entries.length) {
      return { ...base, harness: { ...baseHarness, durationMs: Math.max(0, Date.now() - startedAt) } }
    }

    try {
      const answerBrief = (inputData.match as { answers?: Array<{ masterId: string; text: string }> }).answers
      const brief =
        answerBrief?.map((item) => `【${item.masterId} 的回答摘要】\n${item.text.slice(0, 1400)}`).join('\n\n') ??
        '本次没有可用的回答摘要。'
      const prompt = [
        `用户问题：${inputData.request.question}`,
        `领域：${inputData.request.domain}`,
        `可核对的古籍片段：\n${passagesForPrompt(passages)}`,
        brief,
        '请按系统要求，只输出 3 条简短的会诊补充，每条单独一行、不超过 45 字；不要编号，不要复述整份报告。',
      ].join('\n\n')

      const maxSteps = resolveAgentMaxSteps()
      const result = await runAdvisorHarness({
        candidates: entries.map((entry) => ({
          model: entry.model,
          run: async (text, signal) =>
            summarizeAgentOutput(
              await entry.agent.generate(text, {
                maxSteps,
                abortSignal: signal,
              }),
            ),
        })),
        prompt,
        totalTimeoutMs: resolveAdvisorTimeoutMs(),
        attemptTimeoutMs: resolveAttemptTimeoutMs(process.env, entries.length),
      })

      if (result.fallbackUsed || result.degraded) {
        console.warn(
          `[augur-agent] harness trace=${traceId} mode=${result.mode} fallback=${result.fallbackUsed} degraded=${result.degraded} attempts=${result.attempts
            .map((attempt) => `${attempt.model}:${attempt.status}`)
            .join(',')}`,
        )
      }

      return {
        match: inputData.match,
        mode: result.mode,
        model: result.model,
        passages,
        agentNote: result.agentNote,
        harness: {
          traceId,
          durationMs: Math.max(0, Date.now() - startedAt),
          configuredModels: result.configuredModels,
          attempts: result.attempts,
          fallbackUsed: result.fallbackUsed,
          degraded: result.degraded,
          toolCalls: result.toolCalls,
          toolErrors: result.toolErrors,
          steps: result.steps,
          tokens: result.tokens,
          passageCount: passages.length,
        },
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      console.warn(`[augur-agent] 模型会诊异常，回退本地规则：${message.slice(0, 240)}`)
      return {
        ...base,
        harness: {
          ...baseHarness,
          durationMs: Math.max(0, Date.now() - startedAt),
          degraded: true,
        },
      }
    }
  },
})

export const consultWorkflow = createWorkflow({
  id: 'augur-consult',
  description: 'Augur 会诊工作流：安全网关 → 确定性盲测 → 可选 Mastra 整理（带回退与观测）',
  inputSchema: ConsultInputSchema,
  outputSchema: WorkflowOutputSchema,
})
  .then(prepareStep)
  .then(consultStep)
  .then(advisorStep)
  .commit()

export async function runConsult(input: ConsultInput) {
  const run = await consultWorkflow.createRun()
  const startedAt = Date.now()
  const outcome = await run.start({ inputData: input })
  if (outcome.status === 'success') {
    const result = (outcome as { result?: WorkflowOutput }).result
    if (result?.harness) {
      recordConsultRun({
        id: result.harness.traceId,
        at: Date.now(),
        durationMs: Math.max(0, Date.now() - startedAt),
        mode: result.mode,
        model: result.model,
        configuredModels: result.harness.configuredModels,
        attempts: result.harness.attempts,
        fallbackUsed: result.harness.fallbackUsed,
        degraded: result.harness.degraded,
        toolCalls: result.harness.toolCalls,
        toolErrors: result.harness.toolErrors,
        steps: result.harness.steps,
        tokens: result.harness.tokens,
        passageCount: result.harness.passageCount,
        domain: input.domain,
      })
    }
  }
  return outcome
}