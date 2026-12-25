import { Hono } from 'hono'
import { checkSafety, isBlocking } from '@augur/core'
import { ConsultInputSchema, runConsult } from './workflow.ts'
import {
  agentModelId,
  getAdvisorAgents,
  getAdvisorModelIds,
  resolveAgentMaxSteps,
  resolveAgentBaseUrl,
} from './agents.ts'
import { listConsultToolIds } from './tools.ts'
import { getHarnessMetrics } from './metrics.ts'

export const app = new Hono()

app.get('/health', (c) => {
  const models = getAdvisorModelIds()
  const ready = getAdvisorAgents().length > 0
  return c.json({
    ok: true,
    service: 'augur-agent',
    version: '0.0.13',
    mode: ready ? 'mastra' : 'local',
    model: ready ? agentModelId : null,
    models,
    fallbackCount: Math.max(0, models.length - 1),
    tools: listConsultToolIds(),
    maxSteps: resolveAgentMaxSteps(),
    baseUrlConfigured: Boolean(resolveAgentBaseUrl()),
    timestamp: Date.now(),
  })
})

app.get('/api/harness/metrics', (c) => {
  return c.json({
    ok: true,
    data: {
      service: 'augur-agent',
      version: '0.0.13',
      modelPlan: getAdvisorModelIds(),
      tools: listConsultToolIds(),
      maxSteps: resolveAgentMaxSteps(),
      ...getHarnessMetrics(),
    },
  })
})

app.post('/api/consult', async (c) => {
  let raw: unknown
  try {
    raw = await c.req.json()
  } catch {
    return c.json({ ok: false, code: 'INVALID_JSON', message: '请求体不是合法的 JSON' }, 400)
  }
  const parsed = ConsultInputSchema.safeParse(raw)
  if (!parsed.success) {
    return c.json(
      { ok: false, code: 'INVALID_INPUT', message: parsed.error.issues[0]?.message ?? '问题内容不完整' },
      400,
    )
  }
  const verdict = checkSafety(parsed.data.question)
  if (isBlocking(verdict)) {
    return c.json(
      {
        ok: false,
        code: 'SAFETY_BLOCK',
        message: verdict.message ?? '该问题不适合用术数工具回答，请先照顾好自己的现实状况。',
        detail: { level: verdict.level },
      },
      422,
    )
  }

  try {
    const result = await runConsult(parsed.data)
    if (result.status !== 'success') {
      return c.json({ ok: false, code: 'WORKFLOW_FAILED', message: '会诊工作流未能完成，请稍后再试' }, 500)
    }
    return c.json({
      ok: true,
      data: {
        ...result.result,
        engine: result.result.mode,
      },
    })
  } catch (error) {
    const name = (error as { name?: string })?.name
    if (name === 'SafetyBlockError') {
      return c.json(
        {
          ok: false,
          code: 'SAFETY_BLOCK',
          message: (error as { message?: string }).message ?? '该问题不适合用术数工具回答。',
        },
        422,
      )
    }
    return c.json({ ok: false, code: 'INTERNAL_ERROR', message: 'AI 会诊服务内部异常，请稍后再试' }, 500)
  }
})

app.notFound((c) => c.json({ ok: false, code: 'NOT_FOUND', message: '接口不存在' }, 404))
app.onError((error, c) => {
  console.error('[augur-agent] unhandled error:', error)
  return c.json({ ok: false, code: 'INTERNAL_ERROR', message: 'AI 会诊服务内部异常' }, 500)
})