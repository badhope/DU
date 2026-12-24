import { getDb, user, desc, sql } from '@tianjitai/db'
import { requireAdmin } from '../../utils/auth'
import { apiOk } from '../../utils/response'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const db = getDb()
  let users: Array<{ id: string; name: string; email: string; role: string; createdAt: string }> = []
  try {
    users = db
      .select({ id: user.id, name: user.name, email: user.email, role: user.role, createdAt: user.createdAt })
      .from(user)
      .orderBy(desc(user.createdAt))
      .limit(60)
      .all()
      .map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }))
  } catch {
    users = []
  }
  const total = Number(db.get<{ n: number }>(sql`SELECT COUNT(*) AS n FROM "user"`)?.n ?? 0)
  return apiOk({ total, items: users })
})