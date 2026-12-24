import { getDb, readings, claims, profiles, eq, or, sql } from '@tianjitai/db'
import { getSessionUser } from '../utils/auth'
import { apiOk, voterKeyOf } from '../utils/response'

export default defineEventHandler(async (event) => {
  const user = await getSessionUser(event)
  const db = getDb()
  const visitorKey = voterKeyOf(event, null)
  const key = voterKeyOf(event, user?.id)

  const readingCount = Number(
    (
      db.get<{ n: number }>(sql`
        SELECT COUNT(*) AS n FROM readings
        WHERE ${user ? sql`(user_id = ${user.id} OR visitor_id = ${visitorKey.replace('visitor:', '')})` : sql`visitor_id = ${visitorKey.replace('visitor:', '')}`}
      `) as { n: number } | undefined
    )?.n ?? 0,
  )
  const claimStats = { total: 0, pending: 0, hit: 0, miss: 0, unknown: 0 }
  try {
    const rows = db
      .select({ status: claims.status })
      .from(claims)
      .where(or(eq(claims.voterKey, key), eq(claims.voterKey, visitorKey)))
      .all()
    claimStats.total = rows.length
    for (const row of rows) claimStats[row.status] += 1
  } catch {
    /* ignore */
  }

  let profileCount = 0
  let savedChartCount = 0
  if (user) {
    profileCount = db.select({ n: sql<number>`count(*)` }).from(profiles).where(eq(profiles.userId, user.id)).get()?.n ?? 0
    savedChartCount =
      db.get<{ n: number }>(sql`SELECT COUNT(*) AS n FROM saved_charts WHERE user_id = ${user.id}`)?.n ?? 0
  }

  return apiOk({
    user: user
      ? { id: user.id, name: user.name, email: user.email, role: user.role, createdAt: user.createdAt?.toISOString() ?? null }
      : null,
    stats: {
      readings: readingCount,
      claims: claimStats,
      profiles: Number(profileCount),
      savedCharts: Number(savedChartCount),
    },
  })
})