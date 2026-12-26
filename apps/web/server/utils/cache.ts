/** 极简 TTL 内存缓存：只用于公共只读接口，避免每次请求重复做同一次统计/计算 */
export function ttlCache<T>(ttlMs: number) {
  let cached: { value: T; expiresAt: number } | null = null
  let inflight: Promise<T> | null = null

  return async (loader: () => T | Promise<T>): Promise<T> => {
    if (cached && Date.now() < cached.expiresAt) return cached.value
    if (inflight) return inflight
    inflight = Promise.resolve()
      .then(loader)
      .then((value) => {
        cached = { value, expiresAt: Date.now() + ttlMs }
        return value
      })
      .finally(() => {
        inflight = null
      })
    return inflight
  }
}
