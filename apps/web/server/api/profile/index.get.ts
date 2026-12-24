import { getDb, profiles, eq } from '@tianjitai/db'
import { requireUser } from '../../utils/auth'
import { decryptJson } from '../../utils/crypto'
import { apiOk } from '../../utils/response'

interface StoredBirth {
  date: string
  time: string
  longitude?: number
}

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const db = getDb()
  const rows = db.select().from(profiles).where(eq(profiles.userId, user.id)).all()
  return apiOk({
    items: rows.map((row) => {
      let birth: StoredBirth | null = null
      try {
        birth = decryptJson<StoredBirth>(row.birthEnc)
      } catch {
        birth = null
      }
      return {
        id: row.id,
        name: row.name,
        gender: row.gender,
        date: birth?.date ?? null,
        time: birth?.time ?? null,
        longitude: birth?.longitude ?? null,
        consentAt: row.consentAt.toISOString(),
        createdAt: row.createdAt.toISOString(),
      }
    }),
  })
})