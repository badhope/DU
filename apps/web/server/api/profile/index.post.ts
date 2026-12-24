import { ProfileSaveSchema } from '@tianjitai/shared'
import { getDb, profiles } from '@tianjitai/db'
import { requireUser } from '../../utils/auth'
import { encryptJson, newId } from '../../utils/crypto'
import { apiFail, apiOk, readJsonBody } from '../../utils/response'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const body = await readJsonBody<unknown>(event)
  const parsed = ProfileSaveSchema.safeParse(body)
  if (!parsed.success) apiFail(400, 'INVALID_INPUT', parsed.error.issues[0]?.message ?? '档案内容不完整')
  const { name, date, time, gender, longitude } = parsed.data
  const db = getDb()
  const now = new Date()
  const id = newId('pf')
  const birth = { date, time, ...(longitude !== undefined ? { longitude } : {}) }
  db.insert(profiles)
    .values({
      id,
      userId: user.id,
      name,
      birthEnc: encryptJson(birth),
      gender,
      consentAt: now,
      createdAt: now,
      updatedAt: now,
    })
    .run()
  return apiOk({
    id,
    name,
    date,
    time,
    gender,
    longitude: longitude ?? null,
    consentAt: now.toISOString(),
    createdAt: now.toISOString(),
  })
})