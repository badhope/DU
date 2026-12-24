import { getDb, claims, readings, eq, or, asc } from '@augur/db'
import { masterById } from '@augur/core'
import { getSessionUser } from '../../utils/auth'
import { apiOk, voterKeyOf } from '../../utils/response'

export default defineEventHandler(async (event) => {
  const user = await getSessionUser(event)
  const key = voterKeyOf(event, user?.id)
  const visitorKey = voterKeyOf(event, null)
  const db = getDb()
  const rows = db
    .select()
    .from(claims)
    .where(or(eq(claims.voterKey, key), eq(claims.voterKey, visitorKey)))
    .orderBy(asc(claims.dueAt))
    .all()

  const readingIds = [...new Set(rows.map((row) => row.readingId))]
  const readingQuestions = new Map<string, string>()
  if (readingIds.length) {
    const readable = db.select({ id: readings.id, question: readings.question }).from(readings).all()
    for (const item of readable) readingQuestions.set(item.id, item.question)
  }

  const stats = { total: rows.length, pending: 0, hit: 0, miss: 0, unknown: 0, overdue: 0 }
  const now = Date.now()
  for (const row of rows) {
    stats[row.status] += 1
    if (row.status === 'pending' && row.dueAt.getTime() < now) stats.overdue += 1
  }

  return apiOk({
    stats,
    items: rows.map((claim) => {
      const windowDays = Math.round((claim.dueAt.getTime() - claim.createdAt.getTime()) / 86_400_000)
      const horizon = windowDays <= 100 ? 'short' : windowDays <= 400 ? 'mid' : 'long'
      return {
        id: claim.id,
        readingId: claim.readingId,
        masterId: claim.masterId,
        masterName: masterById(claim.masterId)?.name ?? claim.masterId,
        question: readingQuestions.get(claim.readingId) ?? null,
        horizon,
        text: claim.text,
        dueAt: claim.dueAt.toISOString(),
        createdAt: claim.createdAt.toISOString(),
        status: claim.status,
        overdue: claim.status === 'pending' && claim.dueAt.getTime() < now,
        resolvedAt: claim.resolvedAt ? claim.resolvedAt.toISOString() : null,
      }
    }),
  })
})