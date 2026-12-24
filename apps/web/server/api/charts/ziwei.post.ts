import { calculateZiwei } from '@tianjitai/core'
import { ChartBaziSchema } from '@tianjitai/shared'
import { apiFail, apiOk, readJsonBody } from '../../utils/response'

export default defineEventHandler(async (event) => {
  const body = await readJsonBody<unknown>(event)
  const parsed = ChartBaziSchema.safeParse(body)
  if (!parsed.success) {
    apiFail(400, 'INVALID_INPUT', parsed.error.issues[0]?.message ?? '排盘输入不完整')
  }
  const result = await calculateZiwei(parsed.data)
  if ('error' in result) apiFail(422, 'CHART_FAILED', result.error)
  return apiOk(result)
})