import { getSqlite } from '@augur/db'

export default defineEventHandler(async () => {
  const started = Date.now()
  let dbOk = true
  try {
    getSqlite().prepare('SELECT 1 AS ok').get()
  } catch {
    dbOk = false
  }
  return {
    ok: dbOk,
    service: 'Augur Web 平台',
    version: '0.2.3',
    time: new Date().toISOString(),
    db: dbOk ? 'ready' : 'degraded',
    latencyMs: Date.now() - started,
  }
})