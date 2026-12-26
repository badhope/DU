import { describe, expect, it } from 'vitest'
import { parseLongitudeInput } from '../app/utils/form'

describe('出生地经度解析', () => {
  it('留空表示不做真太阳时校正', () => {
    expect(parseLongitudeInput('')).toEqual({ ok: true })
    expect(parseLongitudeInput('   ')).toEqual({ ok: true })
    expect(parseLongitudeInput(null)).toEqual({ ok: true })
    expect(parseLongitudeInput(undefined)).toEqual({ ok: true })
  })

  it('兼容数字与字符串输入（v-model number 自动转数字）', () => {
    expect(parseLongitudeInput(116.6)).toEqual({ ok: true, value: 116.6 })
    expect(parseLongitudeInput('116.40')).toEqual({ ok: true, value: 116.4 })
    expect(parseLongitudeInput(' 120 ')).toEqual({ ok: true, value: 120 })
    expect(parseLongitudeInput(0)).toMatchObject({ ok: false })
  })

  it('拒绝非数字与超出范围的经度', () => {
    expect(parseLongitudeInput('abc')).toMatchObject({ ok: false })
    expect(parseLongitudeInput(200)).toMatchObject({ ok: false })
    expect(parseLongitudeInput(69.9)).toMatchObject({ ok: false })
    expect(parseLongitudeInput('140.01').ok).toBe(false)
    expect(parseLongitudeInput(Infinity).ok).toBe(false)
  })
})
