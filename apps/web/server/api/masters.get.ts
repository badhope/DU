import { MASTERS, masterById, emptyStats, leaderboardRows, updateElo, type MasterStats, type MasterId } from '@augur/core'
import { getDb, votes, claims, sql } from '@augur/db'
import { ttlCache } from '../utils/cache'

const getMasters = ttlCache(10_000)

export default defineEventHandler((event) => {
  setResponseHeader(event, 'cache-control', 'public, max-age=15, stale-while-revalidate=120')
  return getMasters(computeMasters)
})

function computeMasters() {
  const db = getDb()
  const stats = Object.fromEntries(MASTERS.map((master) => [master.id, emptyStats(master.id)])) as Record<MasterId, MasterStats>

  try {
    const rows = db.select().from(votes).limit(5000).all()
    /* 按时间正序回放 ELO，结果才可复现；数据库默认倒序也不影响数学结果，但保持确定性 */
    const ordered = [...rows].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
    for (const vote of ordered) {
      const a = masterById(vote.masterAId)
      const b = masterById(vote.masterBId)
      if (!a || !b) continue
      const left = stats[a.id as MasterId]
      const right = stats[b.id as MasterId]
      if (!left || !right) continue
      const outcome = vote.choice === 'a' ? 'win' : vote.choice === 'b' ? 'loss' : 'draw'
      const [nextLeft, nextRight] = updateElo(left, right, outcome)
      stats[a.id as MasterId] = nextLeft
      stats[b.id as MasterId] = nextRight
    }

    const claimRows = db
      .select({ masterId: claims.masterId, status: claims.status })
      .from(claims)
      .all()
    for (const row of claimRows) {
      const item = stats[row.masterId as MasterId]
      if (!item) continue
      if (row.status === 'hit') {
        item.claimsResolved += 1
        item.claimsHit += 1
      } else if (row.status === 'miss') {
        item.claimsResolved += 1
        item.claimsMiss += 1
      }
    }
  } catch {
    /* 数据库尚未初始化时返回空榜 */
  }

  const leaderboard = leaderboardRows(Object.values(stats))
  const totalVotes = Number(
    (db.get<{ n: number }>(sql`SELECT COUNT(*) AS n FROM votes`) as { n: number } | undefined)?.n ?? 0,
  )

  return {
    ok: true,
    data: {
      totalVotes,
      masters: MASTERS.map((master) => {
        const row = leaderboard.find((item) => item.masterId === master.id) ?? {
          ...emptyStats(master.id),
          winRate: null,
          wilsonLower: null,
          claimRate: null,
          tier: '见习' as const,
        }
        return { ...master, stats: row }
      }),
      leaderboard,
    },
  }
}
