/** 运营后台用户角色规则：纯函数，便于单测与接口复用 */
export type AdminRole = 'user' | 'operator' | 'admin' | 'owner'
export const ADMIN_ROLE_VALUES: AdminRole[] = ['user', 'operator', 'admin', 'owner']
/** 后台可授予的角色；owner 只能由服务器或环境变量决定 */
export const ADMIN_ASSIGNABLE_ROLES: AdminRole[] = ['user', 'operator', 'admin']
export const ADMIN_ROLE_LABEL: Record<AdminRole, string> = { user: '普通用户', operator: '运营', admin: '管理员', owner: '站长' }

export interface RoleChangeInput {
  actorId: string
  actorRole: AdminRole
  targetId: string
  targetRole: AdminRole
  targetEmail?: string | null
  targetIsEnvAdmin?: boolean
  nextRole: AdminRole | string
}

export type RoleChangeCheck =
  | { ok: true; role: AdminRole }
  | { ok: false; status: number; code: string; message: string }

export function isAdminRoleValue(role: unknown): role is AdminRole {
  return typeof role === 'string' && (ADMIN_ROLE_VALUES as string[]).includes(role)
}

/** 检查一次角色调整是否允许；规则与 UI 的选项来自同一处，避免前后端不一致 */
export function checkRoleChange(input: RoleChangeInput): RoleChangeCheck {
  if (!isAdminRoleValue(input.nextRole) || !ADMIN_ASSIGNABLE_ROLES.includes(input.nextRole)) {
    return { ok: false, status: 400, code: 'INVALID_ROLE', message: '只能调整为普通用户、运营或管理员' }
  }
  if (input.actorRole !== 'admin' && input.actorRole !== 'owner') {
    return { ok: false, status: 403, code: 'FORBIDDEN', message: '运营角色只能查看后台，不能调整用户角色' }
  }
  if (input.actorId === input.targetId) {
    return { ok: false, status: 400, code: 'SELF_CHANGE', message: '不能调整自己的角色，避免误锁后台' }
  }
  if (input.targetRole === 'owner') {
    return { ok: false, status: 403, code: 'OWNER_PROTECTED', message: '站长账号受保护，后台不可调整' }
  }
  if (input.targetIsEnvAdmin) {
    return { ok: false, status: 400, code: 'ENV_ADMIN_PROTECTED', message: '该账号由环境变量授予管理员，后台不可调整' }
  }
  if (input.actorRole === 'admin') {
    if (input.targetRole === 'admin') {
      return { ok: false, status: 403, code: 'ADMIN_PROTECTED', message: '管理员不能调整其他管理员的角色' }
    }
    if (input.nextRole === 'admin') {
      return { ok: false, status: 403, code: 'OWNER_ONLY', message: '只有站长可以授予管理员角色' }
    }
  }
  if (input.targetRole === input.nextRole) {
    return { ok: false, status: 400, code: 'ROLE_UNCHANGED', message: '角色没有变化' }
  }
  return { ok: true, role: input.nextRole }
}

/** 当前操作者可以对目标账号授予哪些角色 */
export function assignableRoles(input: Omit<RoleChangeInput, 'nextRole'>): AdminRole[] {
  return ADMIN_ASSIGNABLE_ROLES.filter((role) => checkRoleChange({ ...input, nextRole: role }).ok)
}
