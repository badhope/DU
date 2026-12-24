import { getManifest } from '@tianjitai/core'
import { getDb, sql } from '@tianjitai/db'
import { installCorpusReader } from './corpus'

export async function platformStats() {
  installCorpusReader()
  const db = getDb()
  const manifest = await getManifest()
  let readings = 0
  let users = 0
  let claims = 0
  let claimsResolved = 0
  try {
    const row = db.get<{ readings: number; users: number; claims: number; resolved: number }>(sql`
      SELECT
        (SELECT COUNT(*) FROM readings) AS readings,
        (SELECT COUNT(*) FROM "user") AS users,
        (SELECT COUNT(*) FROM claims) AS claims,
        (SELECT COUNT(*) FROM claims WHERE status != 'pending') AS resolved
    `)
    readings = Number(row?.readings ?? 0)
    users = Number(row?.users ?? 0)
    claims = Number(row?.claims ?? 0)
    claimsResolved = Number(row?.resolved ?? 0)
  } catch {
    /* 数据库尚未初始化时返回语料统计 */
  }
  return {
    books: manifest.books.length,
    chapters: manifest.books.reduce((sum, book) => sum + book.chapters, 0),
    chars: manifest.totalChars,
    readings,
    users,
    claims,
    claimsResolved,
  }
}