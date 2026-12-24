import { ClaimUpdateSchema } from '@tianjitai/shared'
import { getDb, claims, eq } from '@tianjitai/db'
import { getSessionUser } from '../../utils/auth'
import { apiFail, apiOk, readJsonBody, voterKeyOf } from '../../utils/response'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) apiFail(400, 'MISSING_ID', '缺少断言编号')
  const body = await readJsonBody<unknown>(event)
  const parsed = ClaimUpdateSchema.safeParse(body)
  if (!parsed.success) apiFail(400, 'INVALID_INPUT', '回填状态不合法')

  const user = await getSessionUser(event)
  const key = voterKeyOf(event, user?.id)
  const visitorKey = voterKeyOf(event, null)
  const db = getDb()
  const row = db.select().from(claims).where(eq(claims.id, id)).get()
  if (!row || (row.voterKey !== key && row.voterKey !== visitorKey && !user?.role?.includes('admin'))) {
    apiFail(404, 'CLAIM_NOT_FOUND', '没有找到这条应验记录')
  }
  const resolvedAt = parsed.data.status === 'pending' ? null : new Date()
  db.update(claims)
    .set({ status: parsed.data.status, resolvedAt })
    .where(eq(claims.id, id))
    .run()
  return apiOk({ id, status: parsed.data.status, resolvedAt: resolvedAt?.toISOString() ?? null })
})