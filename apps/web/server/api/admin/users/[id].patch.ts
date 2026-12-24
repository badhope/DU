import { getDb, user, auditLogs, eq } from '@augur/db'
import { isEnvAdminEmail, requireAdmin } from '../../../utils/auth'
import { apiFail, apiOk, readJsonBody } from '../../../utils/response'
import { ADMIN_ROLE_LABEL, checkRoleChange, type AdminRole } from '../../../utils/admin'
import { newId } from '../../../utils/crypto'

/** 调整用户角色；仅 admin/owner 可用，规则集中在 utils/admin 中并写入审计日志 */
export default defineEventHandler(async (event) => {
  const actor = await requireAdmin(event)
  const id = getRouterParam(event, 'id')
  if (!id) apiFail(400, 'INVALID_USER_ID', '缺少用户 ID')
  const body = await readJsonBody<{ role?: string }>(event)
  const nextRole = String(body?.role ?? '')
  const db = getDb()
  const target = db
    .select({ id: user.id, name: user.name, email: user.email, role: user.role })
    .from(user)
    .where(eq(user.id, id))
    .get()
  if (!target) apiFail(404, 'USER_NOT_FOUND', '找不到这个用户')

  const result = checkRoleChange({
    actorId: actor.id,
    actorRole: actor.role,
    targetId: target.id,
    targetRole: target.role as AdminRole,
    targetEmail: target.email,
    targetIsEnvAdmin: isEnvAdminEmail(target.email),
    nextRole,
  })
  if (!result.ok) apiFail(result.status, result.code, result.message)

  const now = new Date()
  try {
    db.transaction((tx) => {
      tx.update(user).set({ role: result.role, updatedAt: now }).where(eq(user.id, target.id)).run()
      tx.insert(auditLogs)
        .values({
          id: newId('al'),
          actorId: actor.id,
          action: 'admin.user.role',
          target: target.id,
          detail: `${ADMIN_ROLE_LABEL[target.role as AdminRole] ?? target.role} → ${ADMIN_ROLE_LABEL[result.role]}`,
          createdAt: now,
        })
        .run()
    })
  } catch {
    apiFail(500, 'ROLE_UPDATE_FAILED', '角色调整失败，请稍后再试')
  }

  return apiOk({ id: target.id, role: result.role, updatedAt: now.toISOString() })
})
