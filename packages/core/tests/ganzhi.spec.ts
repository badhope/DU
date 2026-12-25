import { describe, expect, it } from 'vitest'
import { calculateGanzhi, calculateGanzhiAt, ganzhiLine } from '@/core/ganzhi'

describe('历法干支（默认引擎的确定性历算）', () => {
  it('固定时刻得到固定的年/月/日/时四柱与日主五行', async () => {
    const snap = await calculateGanzhi('2026-12-25', '12:00')
    expect(snap).not.toBeNull()
    expect(snap!.pillars).toEqual({ year: '丙午', month: '庚子', day: '癸酉', hour: '戊午' })
    expect(snap!.dayGan).toBe('癸')
    expect(snap!.dayWuxing).toBe('水')
    expect(snap!.zodiac).toBe('马')
    expect(snap!.lunar).toContain('冬月')
    expect(ganzhiLine(snap!)).toBe('丙午年 · 庚子月 · 癸酉日 · 癸水日主')
    expect(await calculateGanzhi('2026-12-25', '12:00')).toEqual(snap)
  })

  it('按时间戳计算时固定使用中国标准时间，不受服务器时区影响', async () => {
    const epoch = Date.UTC(2026, 11, 25, 4, 0, 0) // 北京时间 2026-12-25 12:00
    const snap = await calculateGanzhiAt(epoch)
    expect(snap?.pillars.day).toBe('癸酉')
    expect(snap?.time).toBe('12:00')
  })

  it('非法日期或越界年份返回 null，而不是顺延出一个假日子', async () => {
    expect(await calculateGanzhi('2026-02-31', '12:00')).toBeNull()
    expect(await calculateGanzhi('1899-12-31', '12:00')).toBeNull()
    expect(await calculateGanzhi('2026-12-25', '25:00')).toBeNull()
  })
})
