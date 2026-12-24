/**
 * 梅花内核：直接拿《梅花易数·卷一》的两个原例做验收。
 *
 * 这类测试的价值在于"外部可核对"——断言里的期望值不是我们自己定的，
 * 是书里写的。起例若改错，第一条就红。
 */
import { describe, expect, it } from 'vitest'
import { castByNumbers, castByTime, mod6, mod8, monthSeason, tiStrength } from '@/core/meihua'
import { HEX_COUNT, hexagram, mutual, relate, changed } from '@/core/gua'

describe('起例算术', () => {
  it('卦以八除、爻以六除：整除不作 0', () => {
    expect(mod8(8)).toBe(8) // 原文"如得八數整，即坤卦，更不必除也"
    expect(mod8(34)).toBe(2)
    expect(mod6(43)).toBe(1)
    expect(mod6(6)).toBe(6)
  })

  it('观梅占：辰年十二月十七日申时 → 泽火革，初爻动，互见乾巽，变咸', () => {
    // 辰年5 + 月12 + 日17 = 34 → 余2 兑为上；加申时9 = 43 → 余3 离为下；43 除六余1 为动爻
    const c = castByTime(5, 12, 17, 9)
    expect(c.numbers).toEqual([5, 12, 17, 9])
    expect(c.total).toBe(43)
    expect(c.upper.name).toBe('兑')
    expect(c.lower.name).toBe('离')
    expect(c.ben.name).toBe('泽火革')
    expect(c.moving).toBe(1)
    expect(c.hu.name).toBe('天风姤') // 互见乾巽
    expect(c.bian.name).toBe('泽山咸') // 初爻变咸
    // 原文"兑金为体，离火克之"——动在下卦，故上卦兑为体
    expect(c.ti.name).toBe('兑')
    expect(c.yong.name).toBe('离')
    expect(c.relation).toBe('yongKeTi')
  })

  it('牡丹占：巳年三月十六日卯时 → 天风姤，五爻动，变鼎，巽木为体受乾金克', () => {
    const c = castByTime(6, 3, 16, 4)
    expect(c.total).toBe(29)
    expect(c.ben.name).toBe('天风姤')
    expect(c.moving).toBe(5)
    expect(c.bian.name).toBe('火风鼎')
    expect(c.hu.name).toBe('乾为天') // 互见重乾
    // 动在上卦 → 下卦巽为体，上卦乾为用；原文"巽木为体，乾金克之"
    expect(c.ti.name).toBe('巽')
    expect(c.yong.name).toBe('乾')
    expect(c.relation).toBe('yongKeTi')
  })

  it('报数占：两数定上下卦，和定动爻', () => {
    const c = castByNumbers(3, 8)
    expect(mod8(3)).toBe(3)
    expect(c.upper.name).toBe('离')
    expect(c.lower.name).toBe('坤') // mod8(8)=8
    expect(c.ben.name).toBe('火地晋') // 上离下坤；明夷是上坤下离，别写反
    expect(c.moving).toBe(mod6(11))
  })
})

describe('卦象结构', () => {
  it('六十四卦表无重复无缺漏', () => {
    expect(HEX_COUNT).toBe(64)
  })

  it('上下卦反序必然得到不同卦（除纯卦外）', () => {
    expect(hexagram([1, 1, 1, 0, 0, 0]).name).toBe('地天泰')
    expect(hexagram([0, 0, 0, 1, 1, 1]).name).toBe('天地否')
  })

  it('体用五种关系穷举', () => {
    expect(relate('jin', 'tu')).toBe('yongShengTi') // 土生金
    expect(relate('jin', 'shui')).toBe('tiShengYong') // 金生水
    expect(relate('jin', 'huo')).toBe('yongKeTi') // 火克金
    expect(relate('jin', 'mu')).toBe('tiKeYong') // 金克木
    expect(relate('jin', 'jin')).toBe('bihe')
  })

  it('变卦只改动爻那一爻', () => {
    const lines = [1, 0, 1, 1, 1, 0] as Array<0 | 1>
    const b = changed(lines, 1)
    expect(b.lines).toEqual([0, 0, 1, 1, 1, 0])
    expect(mutual(lines).lines).toEqual([0, 1, 1, 1, 1, 1]) // 2/3/4 + 3/4/5 爻
  })
})

describe('旺令', () => {
  it('原文"震巽木旺於春，離火旺于夏，乾兌金旺於秋，坎水旺於冬，坤艮土旺於辰戌丑未月"', () => {
    expect(monthSeason(3)).toBe('spring') // 寅
    expect(monthSeason(6)).toBe('summer') // 巳
    expect(monthSeason(9)).toBe('autumn') // 申
    expect(monthSeason(12)).toBe('winter') // 亥
    expect(monthSeason(1)).toBe('winter') // 子
    expect(monthSeason(2)).toBe('earth') // 丑
    expect(monthSeason(5)).toBe('earth') // 辰
    expect(monthSeason(8)).toBe('earth') // 未
    expect(monthSeason(11)).toBe('earth') // 戌

  })

  it('体卦得令与失令判定与原文一致', () => {
    const zhen = { bin: '100' as const, name: '震', symbol: '☳', xiantian: 4, wuxing: 'mu' as const, nature: '雷' }
    const kun = { bin: '000' as const, name: '坤', symbol: '☷', xiantian: 8, wuxing: 'tu' as const, nature: '地' }
    const li = { bin: '101' as const, name: '离', symbol: '☲', xiantian: 3, wuxing: 'huo' as const, nature: '火' }
    expect(tiStrength(zhen, 'spring')).toBe('wang') // 春震巽旺
    expect(tiStrength(kun, 'spring')).toBe('shuai') // 春坤艮衰
    expect(tiStrength(li, 'winter')).toBe('shuai') // 冬离衰
    expect(tiStrength(kun, 'earth')).toBe('wang') // 四季月坤艮旺
  })
})

describe('起卦必须真的用上提问时辰', () => {
  it('不同时辰得到不同的卦（否则时辰参数被忽略了）', async () => {
    const { calculateMeihua } = await import('@/core/meihuaFacts')
    // 同一天、不同时辰：卦必须不同，否则说明 hourZhi 没被使用
    const at = (h: number) => new Date(2026, 10, 6, h, 0, 0)
    const morning = await calculateMeihua(at(6))
    const evening = await calculateMeihua(at(18))
    if ('error' in morning || 'error' in evening) throw new Error('起卦失败')

    // 动爻由时辰决定，至少"变卦"或"动爻"必须不同
    const differs =
      morning.cast.bian.name !== evening.cast.bian.name || morning.cast.moving !== evening.cast.moving
    expect(differs, '同一时辰不该有完全相同的变卦与动爻 —— 说明时辰没传进去').toBe(true)
  })

  it('事实层里写明了用的是哪个时辰', async () => {
    const { calculateMeihua } = await import('@/core/meihuaFacts')
    const result = await calculateMeihua(new Date(2026, 10, 6, 8, 30))
    if ('error' in result) throw new Error(result.error)
    expect(result.fact.summary).toMatch(/[子丑寅卯辰巳午未申酉戌亥]时/)
  })

  it('事实层的体用关系是中文字面，不是内部枚举值', async () => {
    const { calculateMeihua } = await import('@/core/meihuaFacts')
    const result = await calculateMeihua(new Date(2026, 10, 6, 8, 30))
    if ('error' in result) throw new Error(result.error)
    const relation = String(result.fact.fields.relation)
    // 界面会原样渲染这个值：出现 yongShengTi / tiKeYong 这类枚举就是缺陷
    expect(relation).toMatch(/体用比和|用生体|体生用|体克用|用克体/)
    expect(relation).not.toMatch(/[a-z]/i)
  })
})

describe('因事起卦：不同问题得到不同卦', () => {
  it('同一时刻问不同的事，卦象必须不同', async () => {
    /*
     * 只按时刻起卦时，同一时刻的所有问题都是同一个卦 —— 读起来就是同一段话。
     * 梅花易数本有「因事起卦」之法，这里把问题折成两个数参与起卦。
     */
    const { calculateMeihua } = await import('@/core/meihuaFacts')
    const at = new Date(1_700_000_000_000)
    const qs = ['我应该接受北京的工作还是留在成都', '我和合伙人股权怎么分比较合理', '下个月考研还是直接工作']
    const got: string[] = []
    for (const q of qs) {
      const r = await calculateMeihua(at, { question: q })
      if ('error' in r) throw new Error(r.error)
      got.push(`${r.cast.ben.name}/${r.cast.moving}`)
    }
    expect(new Set(got).size, `三个问题得到：${got.join('、')}`).toBe(3)
  })

  it('同一问题重复起卦结果稳定（确定性，不是随机）', async () => {
    const { calculateMeihua } = await import('@/core/meihuaFacts')
    const at = new Date(1_700_000_000_000)
    const q = '我应该接受北京的工作还是留在成都'
    const a = await calculateMeihua(at, { question: q })
    const b = await calculateMeihua(at, { question: q })
    if ('error' in a || 'error' in b) throw new Error('fail')
    expect(a.cast.ben.name).toBe(b.cast.ben.name)
    expect(a.cast.moving).toBe(b.cast.moving)
  })

  it('不给问题时退回纯时辰起卦，保持旧行为', async () => {
    const { calculateMeihua } = await import('@/core/meihuaFacts')
    const at = new Date(1_700_000_000_000)
    const a = await calculateMeihua(at)
    const b = await calculateMeihua(at)
    if ('error' in a || 'error' in b) throw new Error('fail')
    expect(a.cast.ben.name).toBe(b.cast.ben.name)
  })
})

describe('报数起卦事实层（摇签 / 小玩）', () => {
  it('两数定卦并可复核：3、8 → 火地晋，和定动爻', async () => {
    const { calculateMeihuaByNumbers } = await import('@/core/meihuaFacts')
    const result = await calculateMeihuaByNumbers(3, 8, new Date(2026, 10, 6, 10, 0, 0))
    if ('error' in result) throw new Error(result.error)
    expect(result.cast.ben.name).toBe('火地晋')
    expect(result.cast.moving).toBe(5)
    expect(result.fact.fields.numbers).toEqual(['3', '8'])
    expect(result.fact.fields.relation).toMatch(/体用比和|用生体|体生用|体克用|用克体/)
    expect(result.fact.summary).toMatch(/本卦火地晋/)
  })

  it('非法报数返回错误而不抛异常', async () => {
    const { calculateMeihuaByNumbers } = await import('@/core/meihuaFacts')
    const bad = await calculateMeihuaByNumbers(0, -2)
    expect('error' in bad).toBe(true)
  })
})
