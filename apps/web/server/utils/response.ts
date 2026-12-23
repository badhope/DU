import type { H3Event } from 'h3'
import { randomUUID } from 'node:crypto'
import { createError } from 'h3'

export const VISITOR_COOKIE = 'tj_vid'

/** 匿名访客标识：只用来把本机的问事、应验簿串起来，不含身份信息 */
export function getVisitorId(event: H3Event): string {
  const context = event.context as { tjVisitorId?: string }
  if (context.tjVisitorId) return context.tjVisitorId
  const existing = getCookie(event, VISITOR_COOKIE)
  if (existing && /^v_[a-f0-9-]{8,64}$/.test(existing)) {
    context.tjVisitorId = existing
    return existing
  }
  const next = `v_${randomUUID()}`
  context.tjVisitorId = next
  setCookie(event, VISITOR_COOKIE, next, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
    secure: getRequestProtocol(event) === 'https',
  })
  return next
}

/** 有账号按账号聚合，匿名按 cookie 聚合；避免同一浏览器登录前后记录断裂 */
export function voterKeyOf(event: H3Event, userId?: string | null): string {
  return userId ? `user:${userId}` : `visitor:${getVisitorId(event)}`
}

export function apiFail(statusCode: number, code: string, message: string, detail?: Record<string, unknown>): never {
  throw createError({
    statusCode,
    message,
    data: { ok: false, code, message, ...(detail ? { detail } : {}) },
  })
}

export function apiOk<T>(data: T): { ok: true; data: T } {
  return { ok: true, data }
}

export async function readJsonBody<T>(event: H3Event): Promise<T> {
  try {
    return await readBody<T>(event)
  } catch {
    apiFail(400, 'INVALID_BODY', '请求内容不是合法的 JSON')
  }
}