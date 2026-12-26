import { platformStats } from '../utils/stats'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'cache-control', 'public, max-age=30, stale-while-revalidate=300')
  const stats = await platformStats()
  return { ok: true, data: stats }
})