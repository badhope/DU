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

let clientInflight: Promise<CurrentUser | null> | null = null
let clientFetchedAt = 0
const CLIENT_FRESH_MS = 15_000

export function useCurrentUser() {
  const user = useState<CurrentUser | null>('tj-current-user', () => null)
  const loaded = useState<boolean>('tj-current-user-loaded', () => false)

  async function refresh(force = false): Promise<CurrentUser | null> {
    if (import.meta.client && !force && loaded.value && Date.now() - clientFetchedAt < CLIENT_FRESH_MS) {
      return user.value
    }
    if (import.meta.client && !force && clientInflight) return clientInflight
    const request = (async () => {
      try {
        const res = await $fetch<{ ok: boolean; data: MePayload }>('/api/me')
        user.value = res.data.user
      } catch {
        user.value = null
      } finally {
        loaded.value = true
        if (import.meta.client) clientFetchedAt = Date.now()
      }
      return user.value
    })()
    if (!import.meta.client) return request
    clientInflight = request
    try {
      return await request
    } finally {
      if (clientInflight === request) clientInflight = null
    }
  }

  async function logout(): Promise<void> {
    try {
      await $fetch('/api/auth/sign-out', { method: 'POST', credentials: 'include', body: {} })
    } catch {
      /* 即使请求失败也清理前端状态 */
    }
    user.value = null
    loaded.value = true
    if (import.meta.client) {
      clientFetchedAt = 0
      clientInflight = null
    }
  }

  return { user, loaded, refresh, logout }
}

export function isAdminUser(user: CurrentUser | null): boolean {
  return ['admin', 'owner', 'operator'].includes(user?.role ?? '')
}