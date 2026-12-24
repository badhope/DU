import {
  composeBlindMatch,
  checkSafety,
  isBlocking,
  type AskRequest,
  type BlindMatch,
  type MasterId,
} from './core-bridge'
import { getDb, readings, claims, votes, safetyEvents, usageEvents, eq, or, desc } from '@tianjitai/db'
import type { H3Event } from 'h3'
import { decryptJson, encryptJson, hashIdentity, newId } from './crypto'
import { getSessionUser, isAdminRole, type SessionUser } from './auth'
import { apiFail, getVisitorId, voterKeyOf } from './response'
import type { ReadingCreateInput } from '@tianjitai/shared'

/** 依据是否提供生辰，选择不同门派的组合；同一问题 + 日期得到稳定结果，便于复盘 */
export function pickMasterPair(request: AskRequest, dateKey = new Date().toISOString().slice(0, 10)): [MasterId, MasterId] {
  const pool: Array<[MasterId, MasterId]> = request.birth
    ? [
        ['ziping', 'ziwei'],
        ['ziping', 'meihua'],
        ['meihua', 'ziwei'],
      ]
    : [
        ['ziping', 'meihua'],
        ['meihua', 'ziwei'],
      ]
  let sum = 0
  for (const ch of `${request.question}|${request.domain}|${dateKey}`) sum = (sum * 31 + ch.charCodeAt(0)) % 9973
  return pool[sum % pool.length]!
}

export interface ReadingDetail {
  id: string
  question: string
  domain: string
  createdAt: string
  match: BlindMatch
  claims: Array<{
    id: string
    readingId: string
    masterId: string
    text: string
    dueAt: string
    status: 'pending' | 'hit' | 'miss' | 'unknown'
    createdAt: string
    resolvedAt: string | null
  }>
  vote: { choice: 'a' | 'b' | 'draw' | null; counts: { a: number; b: number; draw: number } }
  owner: boolean
}

export async function getOwnedReading(
  event: H3Event,
  id: string,
): Promise<{ row: typeof readings.$inferSelect; user: SessionUser | null }> {
  const db = getDb()
  const row = db.select().from(readings).where(eq(readings.id, id)).get()
  if (!row) apiFail(404, 'READING_NOT_FOUND', '没有找到这份报告，可能已删除或链接有误')
  const user = await getSessionUser(event)
  const visitorId = getVisitorId(event)
  if (!(user && row.userId === user.id) && row.visitorId !== visitorId && !isAdminRole(user?.role)) {
    apiFail(404, 'READING_NOT_FOUND', '没有找到这份报告，或它不是当前账号/设备的记录')
  }
  return { row, user }
}

export async function buildReadingDetail(event: H3Event, id: string): Promise<ReadingDetail> {
  const { row, user } = await getOwnedReading(event, id)
  const db = getDb()
  let match: BlindMatch
  try {
    match = decryptJson<BlindMatch>(row.matchEnc)
  } catch {
    apiFail(500, 'DECRYPT_FAILED', '报告内容无法解密，请检查 TIANJITAI_ENCRYPTION_KEY 是否变更')
  }
  const claimRows = db
    .select()
    .from(claims)
    .where(eq(claims.readingId, id))
    .orderBy(claims.dueAt)
    .all()
  const voteRows = db.select().from(votes).where(eq(votes.readingId, id)).all()
  const counts = { a: 0, b: 0, draw: 0 }
  for (const vote of voteRows) counts[vote.choice] += 1
  const key = voterKeyOf(event, user?.id)
  const mine = voteRows.find((vote) => vote.voterKey === key)
  return {
    id: row.id,
    question: row.question,
    domain: row.domain,
    createdAt: row.createdAt.toISOString(),
    match,
    claims: claimRows.map((claim) => ({
      id: claim.id,
      readingId: claim.readingId,
      masterId: claim.masterId,
      text: claim.text,
      dueAt: claim.dueAt.toISOString(),
      status: claim.status,
      createdAt: claim.createdAt.toISOString(),
      resolvedAt: claim.resolvedAt ? claim.resolvedAt.toISOString() : null,
    })),
    vote: { choice: mine?.choice ?? null, counts },
    owner: Boolean(user && row.userId === user.id),
  }
}

export interface CreateReadingResult {
  id: string
  match: BlindMatch
}

export async function createReading(event: H3Event, input: ReadingCreateInput): Promise<CreateReadingResult> {
  const user = await getSessionUser(event)
  const visitorId = getVisitorId(event)
  const db = getDb()
  const userKey = user ? `user:${user.id}` : `visitor:${visitorId}`

  const verdict = checkSafety(input.question)
  if (isBlocking(verdict)) {
    db.insert(safetyEvents)
      .values({
        id: newId('sf'),
        userHash: hashIdentity(user ? `user:${user.id}` : visitorId),
        level: verdict.level,
        category: verdict.level,
        createdAt: new Date(),
      })
      .run()
    apiFail(422, 'SAFETY_BLOCK', verdict.message ?? '这类问题不适合用术数回答。', {
      level: verdict.level,
    })
  }

  const askedAt = Date.now()
  const request: AskRequest = {
    question: input.question,
    domain: input.domain,
    ...(input.birth ? { birth: input.birth } : {}),
    askedAt,
  }
  const pair = pickMasterPair(request)
  let match: BlindMatch
  try {
    match = await composeBlindMatch(request, pair)
  } catch (error) {
    const message = error instanceof Error ? error.message : '会诊生成失败'
    if (message.includes('不适') || error?.constructor?.name === 'SafetyBlockError') {
      apiFail(422, 'SAFETY_BLOCK', message, { level: 'crisis' })
    }
    console.error('[reading] 会诊生成失败：', error)
    apiFail(500, 'READING_FAILED', '会诊生成失败，请稍后再试或换一种问法')
  }

  const id = newId('rd')
  const notice = match.answers.find((answer) => answer.notice)?.notice ?? null
  const matchEnc = encryptJson(match)
  const now = new Date()

  try {
    db.transaction((tx) => {
      tx.insert(readings)
        .values({
          id,
          userId: user?.id ?? null,
          visitorId,
          question: input.question,
          domain: input.domain,
          matchEnc,
          engine: 'local',
          notice,
          createdAt: now,
        })
        .run()

      const rows = match.answers.flatMap((answer) =>
        answer.claims.map((claim) => ({
          id: newId('cl'),
          readingId: id,
          userId: user?.id ?? null,
          visitorId,
          voterKey: userKey,
          masterId: answer.masterId,
          text: claim.text,
          dueAt: new Date(claim.dueAt),
          status: 'pending' as const,
          createdAt: now,
        })),
      )
      if (rows.length) tx.insert(claims).values(rows).run()
      tx.insert(usageEvents)
        .values({
          id: newId('us'),
          userId: user?.id ?? null,
          kind: 'reading',
          model: 'local-rules-v2',
          tokensIn: 0,
          tokensOut: 0,
          cost: 0,
          meta: JSON.stringify({ domain: input.domain, masters: pair }),
          createdAt: now,
        })
        .run()
    })
  } catch (error) {
    console.error('[reading] 报告入库失败：', error)
    apiFail(500, 'STORAGE_FAILED', '报告保存失败，请稍后再试')
  }

  return { id, match }
}

export function listReadingsForOwner(event: H3Event, user: SessionUser | null, limit = 30) {
  const db = getDb()
  const visitorId = getVisitorId(event)
  /* 登录前后不断档：同时包含账号记录与当前设备匿名记录 */
  const rows = user
    ? db
        .select()
        .from(readings)
        .where(or(eq(readings.userId, user.id), eq(readings.visitorId, visitorId)))
        .orderBy(desc(readings.createdAt))
        .limit(limit)
        .all()
    : db.select().from(readings).where(eq(readings.visitorId, visitorId)).orderBy(desc(readings.createdAt)).limit(limit).all()
  return rows.map((row) => ({
    id: row.id,
    question: row.question,
    domain: row.domain,
    engine: row.engine,
    createdAt: row.createdAt.toISOString(),
  }))
}