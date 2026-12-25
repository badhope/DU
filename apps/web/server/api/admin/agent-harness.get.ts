import { requireAdmin } from '../../utils/auth'
import { apiOk } from '../../utils/response'

/**
 * 运营后台读取 Agent harness 观测指标。
 * Agent 服务未配置或暂时不可达时返回 available:false，不阻断后台页面。
 */
export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const base = (process.env.AUGUR_AGENT_URL || '').replace(/\/$/, '')
  if (!base) {
    return apiOk({ available: false, reason: '尚未配置 AUGUR_AGENT_URL，当前仅本地规则模式' })
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 2500)
  try {
    const response = await fetch(`${base}/api/harness/metrics`, {
      headers: { accept: 'application/json' },
      signal: controller.signal,
    })
    const payload = (await response.json().catch(() => null)) as {
      ok?: boolean
      data?: Record<string, unknown>
    } | null
    if (!response.ok || !payload?.ok || !payload.data) {
      return apiOk({ available: false, reason: `Agent 服务返回异常（HTTP ${response.status}）` })
    }
    return apiOk({ available: true, metrics: payload.data })
  } catch (error) {
    const aborted = (error as { name?: string })?.name === 'AbortError'
    return apiOk({
      available: false,
      reason: aborted ? 'Agent 服务响应超时' : '无法连接 Agent 服务',
    })
  } finally {
    clearTimeout(timer)
  }
})