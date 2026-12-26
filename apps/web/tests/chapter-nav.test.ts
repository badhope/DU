import { describe, expect, it } from 'vitest'
import { chapterVolume, cleanChapterTitle, orderChapters, parseChineseNumber } from '../server/utils/chapter-nav'

describe('古籍章节导航', () => {
  it('解析中文卷次数字', () => {
    expect(parseChineseNumber('一')).toBe(1)
    expect(parseChineseNumber('十')).toBe(10)
    expect(parseChineseNumber('二十一')).toBe(21)
    expect(parseChineseNumber('二十八')).toBe(28)
    expect(parseChineseNumber('一百零三')).toBe(103)
    expect(parseChineseNumber('abc')).toBeNull()
  })

  it('从标题中提取卷次', () => {
    expect(chapterVolume('素問第二十一卷')).toBe(21)
    expect(chapterVolume('靈樞第一卷')).toBe(1)
    expect(chapterVolume('/卷二')).toBe(2)
    expect(chapterVolume('第1部分')).toBeNull()
    expect(chapterVolume('羅序')).toBeNull()
  })

  it('按卷次排序，并把无卷次的序言/卷首留在前面', () => {
    const suwen = [
      { id: 'ch1', title: '素問第一卷' },
      { id: 'ch2', title: '素問第七卷' },
      { id: 'ch3', title: '素問第三卷' },
      { id: 'ch4', title: '素問第二卷' },
    ]
    expect(orderChapters(suwen).map((item) => item.id)).toEqual(['ch1', 'ch4', 'ch3', 'ch2'])

    const ziwei = [
      { id: 'ch1', title: '第1部分' },
      { id: 'ch2', title: '羅序' },
      { id: 'ch3', title: '/卷三' },
      { id: 'ch4', title: '/卷二' },
    ]
    expect(orderChapters(ziwei).map((item) => item.id)).toEqual(['ch1', 'ch2', 'ch4', 'ch3'])

    const hexagrams = [
      { id: 'ch2', title: '/乾之' },
      { id: 'ch3', title: '/坤之' },
      { id: 'ch4', title: '/屯之' },
      { id: 'ch5', title: '/艮之' },
    ]
    expect(orderChapters(hexagrams).map((item) => item.id)).toEqual(['ch2', 'ch3', 'ch4', 'ch5'])
  })

  it('清理占位标题与分隔符', () => {
    expect(cleanChapterTitle('第1部分', 0)).toBe('卷首')
    expect(cleanChapterTitle('/01', 1)).toBe('第 1 节')
    expect(cleanChapterTitle('欽定四庫全書　　　　　子部七', 2)).toBe('第 3 篇')
    expect(cleanChapterTitle('/相人中篇第三', 2)).toBe('相人中篇第三')
    expect(cleanChapterTitle('素問第一卷', 0)).toBe('素問第一卷')
  })
})
