import { describe, expect, it } from 'vitest'
import {
  FLAT_NAV,
  NAV_GROUPS,
  findNavGroupForPath,
  isGroupActive,
  isNavItemActive,
  UTILITY_NAV,
} from '../app/utils/navigation'

describe('全站多级导航目录', () => {
  it('四组目录覆盖全部业务入口且路径不重复', () => {
    expect(NAV_GROUPS.map((group) => group.label)).toEqual(['问占', '排盘', '典籍', '手记'])
    expect(NAV_GROUPS.map((group) => group.id)).toEqual(['ask', 'chart', 'canon', 'journal'])
    expect(FLAT_NAV).toHaveLength(10)
    const targets = FLAT_NAV.map((item) => item.to)
    expect(new Set(targets).size).toBe(targets.length)
    for (const group of NAV_GROUPS) expect(group.items.length).toBeGreaterThanOrEqual(2)
    expect(UTILITY_NAV.map((item) => item.to)).toEqual(['/me', '/about'])
  })

  it('排盘入口按 tab 精确区分当前态', () => {
    const bazi = FLAT_NAV.find((item) => item.id === 'bazi')!
    const ziwei = FLAT_NAV.find((item) => item.id === 'ziwei')!
    const meihua = FLAT_NAV.find((item) => item.id === 'meihua')!
    expect(isNavItemActive(bazi, '/chart', {})).toBe(true)
    expect(isNavItemActive(ziwei, '/chart', {})).toBe(false)
    expect(isNavItemActive(ziwei, '/chart', { tab: 'ziwei' })).toBe(true)
    expect(isNavItemActive(meihua, '/chart', { tab: 'meihua' })).toBe(true)
    expect(isNavItemActive(bazi, '/chart/other', { tab: 'bazi' })).toBe(false)
  })

  it('按路径归属频道分组并识别详情页', () => {
    expect(findNavGroupForPath('/divine')?.id).toBe('ask')
    expect(findNavGroupForPath('/chart', { tab: 'meihua' })?.id).toBe('chart')
    expect(findNavGroupForPath('/library/meihua-yishu/volume-1')?.id).toBe('canon')
    expect(findNavGroupForPath('/knowledge/wuxing-shengke')?.id).toBe('canon')
    expect(findNavGroupForPath('/articles/three-systems-boundaries')?.id).toBe('journal')
    expect(findNavGroupForPath('/')).toBeNull()
    expect(findNavGroupForPath('/reading/rd_x')).toBeNull()
    const canon = NAV_GROUPS.find((group) => group.id === 'canon')!
    expect(isGroupActive(canon, '/knowledge', { category: 'meihua' })).toBe(true)
    expect(isGroupActive(canon, '/divine')).toBe(false)
  })
})
