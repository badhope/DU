import {
  getDb,
  user,
  readings,
  claims,
  profiles,
  savedCharts,
  and,
  or,
  eq,
  desc,
  count,
  inArray,
  sql,
} from '@augur/db'
import { isEnvAdminEmail, requireAdmin } from '../../utils/auth'
import { apiOk } from '../../utils/response'
import { ADMIN_ROLE_VALUES, assignableRoles, isAdminRoleValue, type AdminRole } from '../../utils/admin'

const PAGE_SIZES = [10, 20, 50]

function toInt(value: unknown, fallback: number): number {
  const n = Number(value)
  return Number.isFinite(n) ? Math.trunc(n) : fallback
}

export default defineEventHandler(async (event) => {
  const actor = await requireAdmin(event)
  const db = getDb()
  const query = getQuery(event)
  const q = String(query.q ?? '').trim().slice(0, 60)
  const roleQuery = String(query.role ?? 'all')
  const roleFilter: AdminRole | 'all' = isAdminRoleValue(roleQuery) ? roleQuery : 'all'
  const pageSize = PAGE_SIZES.includes(toInt(query.pageSize, 10)) ? toInt(query.pageSize, 10) : 10
  const page = Math.max(1, toInt(query.page, 1))

  const conditions = []
  if (q) {
    conditions.push(
      or(
        sql`instr(lower(${user.name}), lower(${q})) > 0`,
        sql`instr(lower(${user.email}), lower(${q})) > 0`,
      ),
    )
  }
  if (roleFilter !== 'all') conditions.push(eq(user.role, roleFilter))
  const where = conditions.length ? and(...conditions) : undefined

  let total = 0
  let rows: Array<{ id: string; name: string; email: string; role: AdminRole; createdAt: string }> = []
  let roleCounts: Record<AdminRole, number> = { user: 0, operator: 0, admin: 0, owner: 0 }
  try {
    const totalRow = db.select({ n: count() }).from(user).where(where).get()
    total = Number(totalRow?.n ?? 0)
    const rawRows = db
      .select({ id: user.id, name: user.name, email: user.email, role: user.role, createdAt: user.createdAt })
      .from(user)
      .where(where)
      .orderBy(desc(user.createdAt))
      .limit(pageSize)
      .offset((page - 1) * pageSize)
      .all()
    rows = rawRows.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role as AdminRole,
      createdAt: row.createdAt.toISOString(),
    }))

    const grouped = db.select({ role: user.role, n: count() }).from(user).groupBy(user.role).all()
    roleCounts = { user: 0, operator: 0, admin: 0, owner: 0 }
    for (const item of grouped) {
      if (isAdminRoleValue(item.role)) roleCounts[item.role] = Number(item.n ?? 0)
    }
  } catch {
    rows = []
  }

  const ids = rows.map((row) => row.id)
  const readingMap = new Map<string, number>()
  const claimMap = new Map<string, number>()
  const profileMap = new Map<string, number>()
  const chartMap = new Map<string, number>()
  if (ids.length) {
    try {
      for (const item of db
        .select({ userId: readings.userId, n: count() })
        .from(readings)
        .where(inArray(readings.userId, ids))
        .groupBy(readings.userId)
        .all()) {
        if (item.userId) readingMap.set(item.userId, Number(item.n ?? 0))
      }
      for (const item of db
        .select({ userId: claims.userId, n: count() })
        .from(claims)
        .where(inArray(claims.userId, ids))
        .groupBy(claims.userId)
        .all()) {
        if (item.userId) claimMap.set(item.userId, Number(item.n ?? 0))
      }
      for (const item of db
        .select({ userId: profiles.userId, n: count() })
        .from(profiles)
        .where(inArray(profiles.userId, ids))
        .groupBy(profiles.userId)
        .all()) {
        if (item.userId) profileMap.set(item.userId, Number(item.n ?? 0))
      }
      for (const item of db
        .select({ userId: savedCharts.userId, n: count() })
        .from(savedCharts)
        .where(inArray(savedCharts.userId, ids))
        .groupBy(savedCharts.userId)
        .all()) {
        if (item.userId) chartMap.set(item.userId, Number(item.n ?? 0))
      }
    } catch {
      /* 统计失败时保留 0，不影响用户列表 */
    }
  }

  const canManageRoles = actor.role === 'admin' || actor.role === 'owner'
  const items = rows.map((row) => {
    const isEnvAdmin = isEnvAdminEmail(row.email)
    const options = assignableRoles({
      actorId: actor.id,
      actorRole: actor.role,
      targetId: row.id,
      targetRole: row.role,
      targetEmail: row.email,
      targetIsEnvAdmin: isEnvAdmin,
    })
    let protectReason = ''
    if (!canManageRoles) protectReason = '当前角色只能查看'
    else if (row.id === actor.id) protectReason = '不能调整自己的角色'
    else if (row.role === 'owner') protectReason = '站长账号受保护'
    else if (isEnvAdmin) protectReason = '环境变量授予的管理员'
    else if (actor.role === 'admin' && row.role === 'admin') protectReason = '管理员不能调整其他管理员'
    return {
      ...row,
      isEnvAdmin,
      stats: {
        readings: readingMap.get(row.id) ?? 0,
        claims: claimMap.get(row.id) ?? 0,
        profiles: profileMap.get(row.id) ?? 0,
        savedCharts: chartMap.get(row.id) ?? 0,
      },
      canChangeRole: options.length > 0,
      roleOptions: options,
      protectReason,
    }
  })

  return apiOk({
    total,
    page,
    pageSize,
    pageCount: Math.max(1, Math.ceil(total / pageSize)),
    items,
    roleCounts,
    canManageRoles,
    actor: { id: actor.id, role: actor.role },
    roles: ADMIN_ROLE_VALUES,
  })
})
