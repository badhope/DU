import { describe, expect, it } from 'vitest'
import { citationBookMap, citationHref, citationSearchQuery } from '../app/utils/citation'

describe('报告引文回查链接', () => {
  it('书名映射到阅览室书目 id，未知别名留给全库检索', () => {
    const map = citationBookMap([
      { id: 'meihua-yishu', title: '梅花易数' },
      { id: 'ditiansui', title: '滴天髓' },
    ])
    expect(map['梅花易数']).toBe('meihua-yishu')
    expect(map['滴天髓']).toBe('ditiansui')
    expect(map['黄帝内经']).toBeUndefined()
  })

  it('引文取最长有效分段并去掉标点，长度不超过 24', () => {
    expect(citationSearchQuery('生克不逢，则止以本卦而论之。')).toBe('生克不逢则止以本卦而论之')
    expect(citationSearchQuery('天有阴阳……故春木夏火秋金冬水季土。')).toBe('故春木夏火秋金冬水季土')
    expect(citationSearchQuery('短句。')).toBe('短句')
    expect(citationSearchQuery('甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥天地人和')).toHaveLength(24)
  })

  it('生成限定书目的阅览室检索链接；未识别的书名退回全库检索', () => {
    const map = { '梅花易数': 'meihua-yishu' }
    const href = citationHref('梅花易数', '生克不逢，则止以本卦而论之。', map)
    expect(href).toContain('/library?')
    expect(href).toContain('view=search')
    expect(href).toContain('book=meihua-yishu')
    expect(decodeURIComponent(href)).toContain('q=生克不逢则止以本卦而论之')
    expect(citationHref('黄帝内经', '恬淡虚无，真气从之。', map)).not.toContain('book=')
  })
})
