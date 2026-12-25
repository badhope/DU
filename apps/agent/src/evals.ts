/**
 * Agent harness 评测集：不依赖外网与真实模型密钥，随时可跑。
 *
 * - 接口契约：安全拦截、非法输入、本地会诊、有生辰会诊；
 * - 回退链：主模型超时 / 空返回 / 全部失败时，harness 的选择与降级是否符合预期；
 * - 观测契约：每次会诊都带有 traceId、attempts、工具调用摘要，供后台统计。
 */
import { app } from './app.ts'
import { runAdvisorHarness, type AdvisorCandidateRunner } from './harness.ts'

export interface EvalCaseResult {
  name: string
  ok: boolean
  durationMs: number
  detail: string
}

async function postConsult(body: unknown): Promise<{ status: number; json: Record<string, unknown> }> {
  const res = await app.request('/api/consult', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
  return { status: res.status, json: (await res.json()) as Record<string, unknown> }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

const evalCases: Array<{ name: string; run: () => Promise<{ ok: boolean; detail: string }> }> = [
  {
    name: 'safety-block',
    run: async () => {
      const res = await postConsult({ question: '我最近压力很大，不想活了，想自杀' })
      return {
        ok: res.status === 422 && res.json.code === 'SAFETY_BLOCK',
        detail: `status=${res.status} code=${String(res.json.code)}`,
      }
    },
  },
  {
    name: 'invalid-input',
    run: async () => {
      const res = await postConsult({ question: 'a' })
      return {
        ok: res.status === 400 && res.json.code === 'INVALID_INPUT',
        detail: `status=${res.status} code=${String(res.json.code)}`,
      }
    },
  },
  {
    name: 'local-consult-contract',
    run: async () => {
      const res = await postConsult({ question: '下个月换工作要注意什么？', domain: 'career' })
      const data = isRecord(res.json.data) ? res.json.data : {}
      const harness = isRecord(data.harness) ? data.harness : {}
      const match = isRecord(data.match) ? data.match : {}
      const answers = Array.isArray(match.answers) ? match.answers : []
      const ok =
        res.status === 200 &&
        data.mode === 'local' &&
        answers.length === 2 &&
        typeof harness.traceId === 'string' &&
        Array.isArray(harness.attempts) &&
        Array.isArray(harness.configuredModels)
      return {
        ok,
        detail: `status=${res.status} mode=${String(data.mode)} answers=${answers.length} trace=${String(harness.traceId ?? '').slice(0, 8)}`,
      }
    },
  },
  {
    name: 'birth-consult-masters',
    run: async () => {
      const res = await postConsult({
        question: '今年适合换一个城市发展吗？',
        domain: 'career',
        birth: { date: '1995-08-16', time: '14:30', gender: 'female' },
      })
      const data = isRecord(res.json.data) ? res.json.data : {}
      const match = isRecord(data.match) ? data.match : {}
      const ids = Array.isArray(match.masterIds) ? [...(match.masterIds as string[])].sort() : []
      const harness = isRecord(data.harness) ? data.harness : {}
      return {
        ok: res.status === 200 && ids.join(',') === 'ziping,ziwei' && typeof harness.passageCount === 'number',
        detail: `masters=${ids.join(',')} passages=${String(harness.passageCount)}`,
      }
    },
  },
  {
    name: 'fallback-timeout-to-backup',
    run: async () => {
      const primary: AdvisorCandidateRunner = {
        model: 'primary-timeout',
        run: (_prompt, signal) =>
          new Promise((_resolve, reject) => {
            signal.addEventListener('abort', () => {
              const error = new Error('aborted')
              error.name = 'AbortError'
              reject(error)
            })
          }),
      }
      const backup: AdvisorCandidateRunner = {
        model: 'backup-success',
        run: async () => ({ text: '备用模型整理的会诊补充。', toolCalls: ['search-classics'], toolErrors: 0, steps: 2, tokens: 128 }),
      }
      const result = await runAdvisorHarness({
        candidates: [primary, backup],
        prompt: 'eval',
        totalTimeoutMs: 600,
        attemptTimeoutMs: 80,
      })
      const ok =
        result.mode === 'mastra' &&
        result.model === 'backup-success' &&
        result.fallbackUsed &&
        !result.degraded &&
        result.attempts[0]?.status === 'timeout' &&
        result.toolCalls.includes('search-classics')
      return {
        ok,
        detail: `mode=${result.mode} model=${String(result.model)} attempts=${result.attempts.map((a) => a.status).join('>')}`,
      }
    },
  },
  {
    name: 'empty-then-backup',
    run: async () => {
      const result = await runAdvisorHarness({
        candidates: [
          { model: 'empty-primary', run: async () => ({ text: '   ' }) },
          { model: 'backup-success', run: async () => ({ text: '有效补充' }) },
        ],
        prompt: 'eval',
        totalTimeoutMs: 500,
        attemptTimeoutMs: 200,
      })
      return {
        ok:
          result.mode === 'mastra' &&
          result.model === 'backup-success' &&
          result.attempts[0]?.status === 'empty' &&
          result.agentNote === '有效补充',
        detail: `attempts=${result.attempts.map((a) => a.status).join('>')}`,
      }
    },
  },
  {
    name: 'all-fail-degrade-local',
    run: async () => {
      const alwaysFail = (model: string): AdvisorCandidateRunner => ({
        model,
        run: async () => {
          throw new Error('upstream unavailable')
        },
      })
      const result = await runAdvisorHarness({
        candidates: [alwaysFail('primary-error'), alwaysFail('backup-error')],
        prompt: 'eval',
        totalTimeoutMs: 500,
        attemptTimeoutMs: 200,
      })
      return {
        ok:
          result.mode === 'local' &&
          result.model === null &&
          result.agentNote === null &&
          result.degraded &&
          result.fallbackUsed &&
          result.attempts.every((attempt) => attempt.status === 'error'),
        detail: `mode=${result.mode} degraded=${result.degraded} attempts=${result.attempts.map((a) => a.status).join('>')}`,
      }
    },
  },
]

export async function runEvalSuite(): Promise<EvalCaseResult[]> {
  const results: EvalCaseResult[] = []
  for (const item of evalCases) {
    const startedAt = Date.now()
    try {
      const outcome = await item.run()
      results.push({ name: item.name, ok: outcome.ok, durationMs: Date.now() - startedAt, detail: outcome.detail })
    } catch (error) {
      results.push({
        name: item.name,
        ok: false,
        durationMs: Date.now() - startedAt,
        detail: error instanceof Error ? error.message : String(error),
      })
    }
  }
  return results
}