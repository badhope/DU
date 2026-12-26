import { describe, expect, it } from 'vitest'
import { ttlCache } from '../server/utils/cache'

describe('ttlCache', () => {
  it('同一时间只执行一次加载并复用结果', async () => {
    let calls = 0
    const get = ttlCache(1000)
    const loader = async () => {
      calls += 1
      return { n: calls }
    }
    const [a, b] = await Promise.all([get(loader), get(loader)])
    expect(calls).toBe(1)
    expect(a).toEqual({ n: 1 })
    expect(b).toBe(a)
    const c = await get(loader)
    expect(c).toBe(a)
    expect(calls).toBe(1)
  })

  it('超过 TTL 后重新加载，失败不会缓存脏值', async () => {
    let calls = 0
    const get = ttlCache(20)
    const first = await get(async () => {
      calls += 1
      return calls
    })
    expect(first).toBe(1)
    await new Promise((resolve) => setTimeout(resolve, 35))
    const second = await get(async () => {
      calls += 1
      return calls
    })
    expect(second).toBe(2)
    await new Promise((resolve) => setTimeout(resolve, 35))

    await expect(get(async () => {
      throw new Error('boom')
    })).rejects.toThrow('boom')
    const third = await get(async () => {
      calls += 1
      return calls
    })
    expect(third).toBe(3)
  })
})
