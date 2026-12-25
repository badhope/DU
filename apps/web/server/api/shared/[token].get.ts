import { apiFail, apiOk } from '../../utils/response'
import { getSharedReading } from '../../utils/readings'

/** 公开只读分享：凭不可猜测令牌访问，出生日期与时刻已脱敏 */
export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  setHeader(event, 'X-Robots-Tag', 'noindex, nofollow')
  const token = getRouterParam(event, 'token') ?? ''
  if (!/^sh_[A-Za-z0-9_-]{12,}$/.test(token)) {
    apiFail(404, 'SHARE_NOT_FOUND', '这份分享已撤销或链接有误')
  }
  const data = await getSharedReading(token)
  if (!data) apiFail(404, 'SHARE_NOT_FOUND', '这份分享已撤销或链接有误')
  return apiOk(data)
})
