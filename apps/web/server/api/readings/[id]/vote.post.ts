import { VoteSchema } from '@tianjitai/shared'
import { getDb, votes, eq } from '@tianjitai/db'
import { buildReadingDetail, getOwnedReading } from '../../../utils/readings'
import { apiFail, apiOk, readJsonBody, voterKeyOf } from '../../../utils/response'
import { newId } from '../../../utils/crypto'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) apiFail(400, 'MISSING_ID', '缺少报告编号')
  const body = await readJsonBody<unknown>(event)
  const parsed = VoteSchema.safeParse(body)
  if (!parsed.success) apiFail(400, 'INVALID_INPUT', '投票选项不合法')
  const { row, user } = await getOwnedReading(event, id)
  const detail = await buildReadingDetail(event, id)
  const [masterA, masterB] = detail.match.answers
  if (!masterA || !masterB) apiFail(500, 'INVALID_READING', '报告内容不完整，无法投票')

  const db = getDb()
  const key = voterKeyOf(event, user?.id)
  const now = new Date()
  const existing = db.select().from(votes).where(eq(votes.readingId, row.id)).all().find((v) => v.voterKey === key)
  if (existing) {
    db.update(votes).set({ choice: parsed.data.choice, createdAt: now }).where(eq(votes.id, existing.id)).run()
  } else {
    db.insert(votes)
      .values({
        id: newId('vt'),
        readingId: row.id,
        voterKey: key,
        userId: user?.id ?? null,
        choice: parsed.data.choice,
        masterAId: masterA.masterId,
        masterBId: masterB.masterId,
        createdAt: now,
      })
      .run()
  }
  return apiOk({ choice: parsed.data.choice })
})