import { ttlCache } from '../utils/cache'
import { platformStats } from '../utils/stats'

const getStats = ttlCache(15_000)

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'cache-control', 'public, max-age=30, stale-while-revalidate=300')
  const stats = await getStats(platformStats)
  return { ok: true, data: stats }
})