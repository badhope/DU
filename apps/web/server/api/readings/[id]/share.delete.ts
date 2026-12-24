import { getDb, readingShares, eq } from '@augur/db'
import { apiFail, apiOk, getVisitorId } from '../../../utils/response'
import { canShareReading, getOwnedReading } from '../../../utils/readings'

/** 撤销分享：删除令牌后旧链接立即 404 */
export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) apiFail(400, 'MISSING_ID', '缺少报告编号')
  const { row, user } = await getOwnedReading(event, id)
  if (!canShareReading(row, user, getVisitorId(event))) {
    apiFail(403, 'SHARE_FORBIDDEN', '只有填写这份报告的人可以撤销分享')
  }
  getDb().delete(readingShares).where(eq(readingShares.readingId, id)).run()
  return apiOk({ shared: false })
})
