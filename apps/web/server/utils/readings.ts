import {
  calculateGanzhiAt,
  composeBlindMatch,
  checkSafety,
  isBlocking,
  type AskRequest,
  type BlindMatch,
  type MasterId,
  type GanzhiSnapshot,
} from './core-bridge'
import { getDb, readings, readingShares, claims, votes, safetyEvents, usageEvents, eq, or, desc, inArray } from '@augur/db'
import type { H3Event } from 'h3'
import { decryptJson, encryptJson, hashIdentity, newId } from './crypto'
import { getSessionUser, isAdminRole, type SessionUser } from './auth'
import { apiFail, getVisitorId, voterKeyOf } from './response'
import type { ReadingCreateInput } from '@augur/shared'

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
  askedGanzhi: GanzhiSnapshot | null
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
  /** 当前访问者能否生成/撤销分享（管理员仅查看他人报告时不可） */
  canShare: boolean
  share: { token: string; path: string } | null
}

/** 出生日期、时刻、真太阳时校正与紫微公农历生日都不进公开分享页 */
const PRIVATE_FACT_FIELDS = new Set(['date', 'time', 'trueSolarTime', 'solarDate', 'lunarDate'])
const PRIVATE_LINE_RE = /^\s*(?:[-•]\s*)?(公历|出生时间|真太阳时|农历)[：:]/

function privateTokens(match: BlindMatch): string[] {
  const tokens = new Set<string>()
  const add = (value: unknown) => {
    if (typeof value !== 'string') return
    const text = value.trim()
    if (text.length >= 4) tokens.add(text)
  }
  const addDate = (value: string) => {
    add(value)
    const parts = value.split('-')
    if (parts.length === 3) add(parts.map((part) => String(Number(part))).join('-'))
  }
  if (match.request.birth) {
    addDate(match.request.birth.date)
    add(match.request.birth.time)
  }
  for (const answer of match.answers) {
    for (const fact of answer.facts) {
      for (const key of PRIVATE_FACT_FIELDS) {
        const value = fact.fields[key]
        if (typeof value !== 'string') continue
        if (key === 'trueSolarTime') {
          add(value)
          addDate(value.split(' ')[0] ?? '')
        } else if (key === 'solarDate' || key === 'date') {
          addDate(value)
        } else {
          add(value)
        }
      }
    }
  }
  return [...tokens].sort((a, b) => b.length - a.length)
}

function redactText(text: string, tokens: string[]): string {
  let output = text
  for (const token of tokens) output = output.split(token).join('（已隐去）')
  return output
}

function redactBlock(text: string, tokens: string[]): string {
  return text
    .split('\n')
    .filter((line) => !PRIVATE_LINE_RE.test(line))
    .map((line) => redactText(line, tokens))
    .join('\n')
}

/** 去掉整行出生信息与文中日期时间残留，保留四柱、五行、卦象等可公开盘面 */
function redactLines(lines: string[], tokens: string[]): string[] {
  return lines
    .filter((line) => !PRIVATE_LINE_RE.test(line))
    .map((line) => redactText(line, tokens))
}

export function sanitizeSharedMatch(match: BlindMatch): BlindMatch {
  const { birth: _birth, ...request } = match.request
  const { vote: _vote, votedAt: _votedAt, ...rest } = match
  const tokens = privateTokens(match)
  return {
    ...rest,
    request,
    answers: match.answers.map((answer) => ({
      ...answer,
      text: redactBlock(answer.text, tokens),
      sections: answer.sections.map((section) => ({ ...section, lines: redactLines(section.lines, tokens) })),
      facts: answer.facts.map((fact) => ({
        ...fact,
        summary: redactText(fact.summary, tokens),
        fields: Object.fromEntries(Object.entries(fact.fields).filter(([key]) => !PRIVATE_FACT_FIELDS.has(key))),
      })),
    })) as BlindMatch['answers'],
  }
}

export interface SharedReading {
  question: string
  domain: string
  createdAt: string
  askedGanzhi: GanzhiSnapshot | null
  match: BlindMatch
  claims: ReadingDetail['claims']
  counts: { a: number; b: number; draw: number }
}

export function canShareReading(row: typeof readings.$inferSelect, user: SessionUser | null, visitorId: string): boolean {
  return Boolean(user && row.userId === user.id) || row.visitorId === visitorId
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
    apiFail(500, 'DECRYPT_FAILED', '报告内容无法解密，请检查 AUGUR_ENCRYPTION_KEY 是否变更')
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
  const shareRow = db.select().from(readingShares).where(eq(readingShares.readingId, id)).get()
  const askedGanzhi = await calculateGanzhiAt(match.request.askedAt)
  return {
    id: row.id,
    question: row.question,
    domain: row.domain,
    createdAt: row.createdAt.toISOString(),
    askedGanzhi,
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
    canShare: canShareReading(row, user, getVisitorId(event)),
    share: shareRow ? { token: shareRow.token, path: `/s/${shareRow.token}` } : null,
  }
}

/** 公开分享只读视图：不含出生信息、分享归属、个人投票与撤回的令牌 */
export async function getSharedReading(token: string): Promise<SharedReading | null> {
  const db = getDb()
  const share = db.select().from(readingShares).where(eq(readingShares.token, token)).get()
  if (!share) return null
  const row = db.select().from(readings).where(eq(readings.id, share.readingId)).get()
  if (!row) return null
  let match: BlindMatch
  try {
    match = decryptJson<BlindMatch>(row.matchEnc)
  } catch {
    return null
  }
  const claimRows = db.select().from(claims).where(eq(claims.readingId, row.id)).orderBy(claims.dueAt).all()
  const voteRows = db.select().from(votes).where(eq(votes.readingId, row.id)).all()
  const counts = { a: 0, b: 0, draw: 0 }
  for (const vote of voteRows) counts[vote.choice] += 1
  const askedGanzhi = await calculateGanzhiAt(match.request.askedAt)
  return {
    question: row.question,
    domain: row.domain,
    createdAt: row.createdAt.toISOString(),
    askedGanzhi,
    match: sanitizeSharedMatch(match),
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
    counts,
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
  const sharedIds = new Set<string>()
  if (rows.length) {
    const shares = db
      .select({ readingId: readingShares.readingId })
      .from(readingShares)
      .where(
        inArray(
          readingShares.readingId,
          rows.map((row) => row.id),
        ),
      )
      .all()
    for (const share of shares) sharedIds.add(share.readingId)
  }
  return rows.map((row) => ({
    id: row.id,
    question: row.question,
    domain: row.domain,
    engine: row.engine,
    shared: sharedIds.has(row.id),
    createdAt: row.createdAt.toISOString(),
  }))
}