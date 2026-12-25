import { describe, expect, it } from 'vitest'
import {
  BOOK_CATEGORIES,
  bookSubjectId,
  countBooksByCategory,
  filterBooksByCategory,
  isBookCategoryId,
} from '../app/utils/library'

const BOOKS = [
  { id: 'suwen' },
  { id: 'lingshu' },
  { id: 'sanming-tonghui' },
  { id: 'ditiansui' },
  { id: 'ziwei-doushu' },
  { id: 'meihua-yishu' },
  { id: 'jingshi-yizhuan' },
  { id: 'jiaoshi-yilin' },
  { id: 'qimen-yuanling' },
  { id: 'liuren-zhinan' },
  { id: 'shenxiang-tieguandao' },
  { id: 'xufu-xiangfa' },
]

describe('典籍学问分类', () => {
  it('十二部书都归入明确的学问类别', () => {
    expect(bookSubjectId('suwen')).toBe('yili')
    expect(bookSubjectId('sanming-tonghui')).toBe('ziping')
    expect(bookSubjectId('ziwei-doushu')).toBe('ziwei')
    expect(bookSubjectId('meihua-yishu')).toBe('yizhan')
    expect(bookSubjectId('qimen-yuanling')).toBe('sanshi')
    expect(bookSubjectId('xufu-xiangfa')).toBe('xiangfa')
    const subjectIds = new Set(BOOKS.map((book) => bookSubjectId(book.id)))
    expect(subjectIds.size).toBe(6)
    for (const id of subjectIds) {
      expect(BOOK_CATEGORIES.some((category) => category.id === id)).toBe(true)
    }
  })

  it('分类计数之和等于书目总数', () => {
    const counts = countBooksByCategory(BOOKS)
    const sum = BOOK_CATEGORIES.filter((category) => category.id !== 'all').reduce(
      (total, category) => total + counts[category.id],
      0,
    )
    expect(counts.all).toBe(12)
    expect(sum).toBe(12)
    expect(counts.yizhan).toBe(3)
    expect(counts.yili).toBe(2)
    expect(counts.sanshi).toBe(2)
  })

  it('按分类筛选并可校验分类 id', () => {
    expect(filterBooksByCategory(BOOKS, 'all')).toHaveLength(12)
    expect(filterBooksByCategory(BOOKS, 'yizhan').map((book) => book.id)).toEqual([
      'meihua-yishu',
      'jingshi-yizhuan',
      'jiaoshi-yilin',
    ])
    expect(isBookCategoryId('xiangfa')).toBe(true)
    expect(isBookCategoryId('unknown')).toBe(false)
  })
})
