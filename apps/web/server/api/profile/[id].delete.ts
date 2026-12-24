import { getDb, profiles, eq, and } from '@tianjitai/db'
import { requireUser } from '../../utils/auth'
import { apiFail, apiOk } from '../../utils/response'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const id = getRouterParam(event, 'id')
  if (!id) apiFail(400, 'MISSING_ID', '缺少档案编号')
  const db = getDb()
  const row = db.select().from(profiles).where(and(eq(profiles.id, id), eq(profiles.userId, user.id))).get()
  if (!row) apiFail(404, 'PROFILE_NOT_FOUND', '没有找到这份出生档案')
  db.delete(profiles).where(eq(profiles.id, id)).run()
  return apiOk({ id, deleted: true })
})