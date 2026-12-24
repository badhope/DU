import { z } from 'zod'
import { getDb, savedCharts, eq, and, desc } from '@tianjitai/db'
import { requireUser } from '../utils/auth'
import { decryptJson, encryptJson, newId } from '../utils/crypto'
import { apiFail, apiOk, readJsonBody } from '../utils/response'

const SaveChartSchema = z.object({
  title: z.string().trim().min(1).max(40),
  kind: z.enum(['bazi', 'ziwei', 'meihua']),
  input: z.record(z.string(), z.unknown()),
  result: z.record(z.string(), z.unknown()),
})

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const body = await readJsonBody<unknown>(event)
  const parsed = SaveChartSchema.safeParse(body)
  if (!parsed.success) apiFail(400, 'INVALID_INPUT', parsed.error.issues[0]?.message ?? '盘面数据不完整')
  const { title, kind, input, result } = parsed.data

  const db = getDb()
  const existing = db
    .select({ id: savedCharts.id })
    .from(savedCharts)
    .where(and(eq(savedCharts.userId, user.id)))
    .orderBy(desc(savedCharts.createdAt))
    .all()
  if (existing.length >= 50) apiFail(400, 'CHART_LIMIT', '最多保存 50 张盘面，请先删除旧记录')

  const id = newId('ch')
  db.insert(savedCharts)
    .values({
      id,
      userId: user.id,
      title,
      kind,
      inputEnc: encryptJson(input),
      resultEnc: encryptJson(result),
      createdAt: new Date(),
    })
    .run()
  return apiOk({ id, title, kind })
})