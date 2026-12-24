import { getDb, savedCharts, eq, and } from '@tianjitai/db'
import { requireUser } from '../../utils/auth'
import { apiFail, apiOk } from '../../utils/response'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const id = getRouterParam(event, 'id')
  if (!id) apiFail(400, 'MISSING_ID', '缺少盘面编号')
  const db = getDb()
  const row = db.select().from(savedCharts).where(and(eq(savedCharts.id, id), eq(savedCharts.userId, user.id))).get()
  if (!row) apiFail(404, 'CHART_NOT_FOUND', '没有找到这张盘面')
  db.delete(savedCharts).where(eq(savedCharts.id, id)).run()
  return apiOk({ id, deleted: true })
})