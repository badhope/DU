export interface CurrentUser {
  id: string
  name: string
  email: string
  role: 'user' | 'operator' | 'admin' | 'owner'
  createdAt?: string | null
}

export interface MePayload {
  user: CurrentUser | null
  stats: {
    readings: number
    claims: { total: number; pending: number; hit: number; miss: number; unknown: number }
    profiles: number
    savedCharts: number
  }
}

export function useCurrentUser() {
  const user = useState<CurrentUser | null>('tj-current-user', () => null)
  const loaded = useState<boolean>('tj-current-user-loaded', () => false)

  async function refresh(): Promise<CurrentUser | null> {
    try {
      const res = await $fetch<{ ok: boolean; data: MePayload }>('/api/me')
      user.value = res.data.user
    } catch {
      user.value = null
    } finally {
      loaded.value = true
    }
    return user.value
  }

  async function logout(): Promise<void> {
    try {
      await $fetch('/api/auth/sign-out', { method: 'POST', credentials: 'include', body: {} })
    } catch {
      /* 即使请求失败也清理前端状态 */
    }
    user.value = null
  }

  return { user, loaded, refresh, logout }
}

export function isAdminUser(user: CurrentUser | null): boolean {
  return ['admin', 'owner', 'operator'].includes(user?.role ?? '')
}