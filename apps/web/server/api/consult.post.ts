import { ReadingCreateSchema } from '@tianjitai/shared'
import { apiFail, apiOk, readJsonBody } from '../utils/response'

/**
 * 可选的 AI 会诊代理。
 *
 * 平台默认用本地确定性内核生成会诊；只有配置了 TIANJITAI_AGENT_URL 时，
 * 才把请求转发给独立的 Mastra 服务（apps/agent）。Agent 服务不可用时
 * 明确返回 503，由界面提示“当前为本地规则模式”，不阻断主流程。
 */
export default defineEventHandler(async (event) => {
  const agentUrl = (process.env.TIANJITAI_AGENT_URL || '').replace(/\/$/, '')
  if (!agentUrl) {
    apiFail(503, 'AGENT_UNAVAILABLE', '尚未配置 AI 会诊服务（apps/agent），当前使用本地规则模式', { mode: 'local' })
  }
  const body = await readJsonBody<unknown>(event)
  const parsed = ReadingCreateSchema.safeParse(body)
  if (!parsed.success) apiFail(400, 'INVALID_INPUT', parsed.error.issues[0]?.message ?? '问题内容不完整')

  const controller = new AbortController()
  const configured = Number(process.env.TIANJITAI_AGENT_TIMEOUT_MS)
  const timeoutMs =
    Number.isFinite(configured) && configured > 0 ? Math.min(configured + 15_000, 135_000) : 90_000
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(`${agentUrl}/api/consult`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(parsed.data),
      signal: controller.signal,
    })
    const payload = (await response.json().catch(() => null)) as { ok?: boolean; data?: unknown; message?: string } | null
    if (!response.ok || !payload?.ok) {
      apiFail(502, 'AGENT_FAILED', payload?.message || 'AI 会诊服务返回异常')
    }
    return apiOk(payload.data ?? payload)
  } catch (error) {
    if ((error as { name?: string })?.name === 'AbortError') {
      apiFail(504, 'AGENT_TIMEOUT', 'AI 会诊服务响应超时，请稍后重试或继续使用本地模式')
    }
    const err = error as { data?: { message?: string }; message?: string }
    if (err?.data?.message) apiFail(502, 'AGENT_FAILED', err.data.message)
    apiFail(503, 'AGENT_UNAVAILABLE', '无法连接 AI 会诊服务，当前使用本地规则模式')
  } finally {
    clearTimeout(timer)
  }
})