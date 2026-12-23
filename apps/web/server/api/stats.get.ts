import { platformStats } from '../utils/stats'

export default defineEventHandler(async () => {
  const stats = await platformStats()
  return { ok: true, data: stats }
})