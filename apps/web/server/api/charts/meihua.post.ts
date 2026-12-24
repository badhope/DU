import { calculateMeihua } from '@tianjitai/core'
import { ChartMeihuaSchema } from '@tianjitai/shared'
import { apiFail, apiOk, readJsonBody } from '../../utils/response'

export default defineEventHandler(async (event) => {
  const body = await readJsonBody<unknown>(event)
  const parsed = ChartMeihuaSchema.safeParse(body)
  if (!parsed.success) {
    apiFail(400, 'INVALID_INPUT', parsed.error.issues[0]?.message ?? '起卦输入不合法')
  }
  const at = new Date(parsed.data.at ?? Date.now())
  const result = await calculateMeihua(at, parsed.data.question ? { question: parsed.data.question } : {})
  if ('error' in result) apiFail(422, 'CHART_FAILED', result.error)
  return apiOk(result)
})