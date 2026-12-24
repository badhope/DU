import { ReadingCreateSchema } from '@tianjitai/shared'
import { apiFail, apiOk, readJsonBody } from '../../utils/response'
import { createReading } from '../../utils/readings'

export default defineEventHandler(async (event) => {
  const body = await readJsonBody<unknown>(event)
  const parsed = ReadingCreateSchema.safeParse(body)
  if (!parsed.success) {
    apiFail(400, 'INVALID_INPUT', parsed.error.issues[0]?.message ?? '问题内容不完整')
  }
  const created = await createReading(event, parsed.data)
  return apiOk({
    id: created.id,
    redirect: `/reading/${created.id}`,
    masterIds: created.match.masterIds,
  })
})