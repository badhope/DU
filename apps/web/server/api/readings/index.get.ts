import { apiOk } from '../../utils/response'
import { getSessionUser } from '../../utils/auth'
import { listReadingsForOwner } from '../../utils/readings'

export default defineEventHandler(async (event) => {
  const user = await getSessionUser(event)
  return apiOk({ items: listReadingsForOwner(event, user) })
})