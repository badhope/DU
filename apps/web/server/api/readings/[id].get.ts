import { apiOk } from '../../utils/response'
import { buildReadingDetail } from '../../utils/readings'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) apiFail(400, 'MISSING_ID', '缺少报告编号')
  const detail = await buildReadingDetail(event, id)
  return apiOk(detail)
})