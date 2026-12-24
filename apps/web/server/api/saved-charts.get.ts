import { getDb, savedCharts, eq, desc } from '@tianjitai/db'
import { requireUser } from '../utils/auth'
import { decryptJson } from '../utils/crypto'
import { apiOk } from '../utils/response'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const db = getDb()
  const rows = db.select().from(savedCharts).where(eq(savedCharts.userId, user.id)).orderBy(desc(savedCharts.createdAt)).limit(30).all()
  return apiOk({
    items: rows.map((row) => {
      let input: unknown = null
      let result: unknown = null
      try {
        input = decryptJson(row.inputEnc)
        result = decryptJson(row.resultEnc)
      } catch {
        input = null
        result = null
      }
      return {
        id: row.id,
        title: row.title,
        kind: row.kind,
        input,
        result,
        createdAt: row.createdAt.toISOString(),
      }
    }),
  })
})