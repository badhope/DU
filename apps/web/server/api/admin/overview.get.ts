import { getDb, sql, readings, safetyEvents, auditLogs, usageEvents, eq, desc } from '@tianjitai/db'
import { requireAdmin } from '../../utils/auth'
import { apiOk } from '../../utils/response'
import { platformStats } from '../../utils/stats'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const db = getDb()
  const stats = await platformStats()

  const counts = db.get<{
    readings: number
    users: number
    claims: number
    votes: number
    safety: number
    profiles: number
    savedCharts: number
    articles: number
  }>(sql`
    SELECT
      (SELECT COUNT(*) FROM readings) AS readings,
      (SELECT COUNT(*) FROM "user") AS users,
      (SELECT COUNT(*) FROM claims) AS claims,
      (SELECT COUNT(*) FROM votes) AS votes,
      (SELECT COUNT(*) FROM safety_events) AS safety,
      (SELECT COUNT(*) FROM profiles) AS profiles,
      (SELECT COUNT(*) FROM saved_charts) AS savedCharts,
      (SELECT COUNT(*) FROM articles) AS articles
  `) ?? {
    readings: 0,
    users: 0,
    claims: 0,
    votes: 0,
    safety: 0,
    profiles: 0,
    savedCharts: 0,
    articles: 0,
  }

  let recentReadings: Array<{ id: string; domain: string; engine: string; createdAt: string }> = []
  let safety: Array<{ id: string; level: string; category: string; createdAt: string }> = []
  let audits: Array<{ id: string; action: string; target: string | null; detail: string | null; createdAt: string }> = []
  let usage = { total: 0, tokensIn: 0, tokensOut: 0, cost: 0 }
  try {
    recentReadings = db
      .select({ id: readings.id, domain: readings.domain, engine: readings.engine, createdAt: readings.createdAt })
      .from(readings)
      .orderBy(desc(readings.createdAt))
      .limit(12)
      .all()
      .map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }))
    safety = db
      .select({
        id: safetyEvents.id,
        level: safetyEvents.level,
        category: safetyEvents.category,
        createdAt: safetyEvents.createdAt,
      })
      .from(safetyEvents)
      .orderBy(desc(safetyEvents.createdAt))
      .limit(12)
      .all()
      .map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }))
    audits = db
      .select({
        id: auditLogs.id,
        action: auditLogs.action,
        target: auditLogs.target,
        detail: auditLogs.detail,
        createdAt: auditLogs.createdAt,
      })
      .from(auditLogs)
      .orderBy(desc(auditLogs.createdAt))
      .limit(20)
      .all()
      .map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }))
    const agg = db.get<{ total: number; tin: number; tout: number; cost: number }>(sql`
      SELECT COUNT(*) AS total, COALESCE(SUM(tokens_in),0) AS tin, COALESCE(SUM(tokens_out),0) AS tout, COALESCE(SUM(cost),0) AS cost FROM usage_events
    `)
    if (agg) usage = { total: agg.total, tokensIn: agg.tin, tokensOut: agg.tout, cost: agg.cost }
  } catch {
    /* 容错 */
  }

  return apiOk({
    corpus: { books: stats.books, chapters: stats.chapters, chars: stats.chars },
    counts: {
      readings: Number(counts.readings),
      users: Number(counts.users),
      claims: Number(counts.claims),
      votes: Number(counts.votes),
      safety: Number(counts.safety),
      profiles: Number(counts.profiles),
      savedCharts: Number(counts.savedCharts),
      articles: Number(counts.articles),
    },
    usage,
    recentReadings,
    safetyEvents: safety,
    auditLogs: audits,
  })
})