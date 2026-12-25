import { platformStats } from '../utils/stats'

export default defineEventHandler(async () => {
  const started = Date.now()
  let dbOk = true
  try {
    await platformStats()
  } catch {
    dbOk = false
  }
  return {
    ok: dbOk,
    service: 'Augur Web 平台',
    version: '0.0.12',
    time: new Date().toISOString(),
    db: dbOk ? 'ready' : 'degraded',
    latencyMs: Date.now() - started,
  }
})