import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { fromNodeHeaders } from 'better-auth/node'
import { getDb, schema } from '@augur/db'
import type { H3Event } from 'h3'

const DEV_SECRET = 'augur-local-dev-auth-secret-change-me-in-production-32'

function resolveSecret(): string {
  return process.env.BETTER_AUTH_SECRET || process.env.AUGUR_AUTH_SECRET || DEV_SECRET
}

function adminEmails(): string[] {
  return (process.env.AUGUR_ADMIN_EMAILS || process.env.AUGUR_ADMIN_EMAIL || '')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean)
}

/** 是否由部署环境变量固定的管理员；这类账号不应在后台被降级 */
export function isEnvAdminEmail(email: string | null | undefined): boolean {
  return Boolean(email && adminEmails().includes(email.toLowerCase()))
}

export const auth = betterAuth({
  appName: 'Augur',
  baseURL: process.env.BETTER_AUTH_URL || 'http://127.0.0.1:3000',
  secret: resolveSecret(),
  database: drizzleAdapter(getDb(), {
    provider: 'sqlite',
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    autoSignIn: true,
  },
  user: {
    additionalFields: {
      role: {
        type: 'string',
        required: false,
        defaultValue: 'user',
        input: false,
      },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 14,
    updateAge: 60 * 60 * 24,
  },
  advanced: {
    cookiePrefix: 'augur',
  },
})

export interface SessionUser {
  id: string
  name: string
  email: string
  role: 'user' | 'operator' | 'admin' | 'owner'
  createdAt?: Date
}

/** 首次加载 better-auth 依赖较重，服务启动后在后台预热，避免首位访客承担冷启动耗时 */
export async function warmAuth(): Promise<void> {
  try {
    await auth.api.getSession({ headers: new Headers() })
  } catch {
    /* 预热失败不影响正常请求，真实请求会再次初始化 */
  }
}

export async function getSessionUser(event: H3Event): Promise<SessionUser | null> {
  try {
    const headers = fromNodeHeaders(event.node.req.headers)
    const result = await auth.api.getSession({ headers })
    if (!result?.user) return null
    const raw = result.user as unknown as {
      id: string
      name: string
      email: string
      role?: string
      createdAt?: Date
    }
    const isEnvAdmin = adminEmails().includes(raw.email.toLowerCase())
    const role = (isEnvAdmin ? 'admin' : raw.role || 'user') as SessionUser['role']
    return {
      id: raw.id,
      name: raw.name,
      email: raw.email,
      role,
      ...(raw.createdAt ? { createdAt: raw.createdAt } : {}),
    }
  } catch {
    return null
  }
}

export function isAdminRole(role: string | undefined | null): boolean {
  return role === 'admin' || role === 'owner' || role === 'operator'
}

export async function requireUser(event: H3Event): Promise<SessionUser> {
  const user = await getSessionUser(event)
  if (!user) {
    throw createError({
      statusCode: 401,
      message: '请先登录后再继续',
      data: { ok: false, code: 'UNAUTHENTICATED', message: '请先登录后再继续' },
    })
  }
  return user
}

export async function requireAdmin(event: H3Event): Promise<SessionUser> {
  const user = await requireUser(event)
  if (!isAdminRole(user.role)) {
    throw createError({
      statusCode: 403,
      message: '需要管理员权限',
      data: { ok: false, code: 'FORBIDDEN', message: '需要管理员权限' },
    })
  }
  return user
}