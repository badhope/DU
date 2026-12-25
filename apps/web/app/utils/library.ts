export type BookCategoryId = 'all' | 'ziping' | 'ziwei' | 'yizhan' | 'sanshi' | 'xiangfa' | 'yili'
export type BookSubjectId = Exclude<BookCategoryId, 'all'>

export interface BookCategory {
  id: BookCategoryId
  label: string
  glyph: string
  note: string
}

export const BOOK_CATEGORIES: BookCategory[] = [
  { id: 'all', label: '全部', glyph: '典', note: '十二部公版古籍，从经部医理到命理占法都在这里。' },
  { id: 'ziping', label: '子平命理', glyph: '命', note: '先立日主与月令，再看十神、格局与寒暖燥湿。' },
  { id: 'ziwei', label: '紫微斗数', glyph: '星', note: '以十二宫为主题地图，读主辅星、四化与大限。' },
  { id: 'yizhan', label: '易占', glyph: '卦', note: '从观象、起卦到本互变三卦，学一套看变化的方法。' },
  { id: 'sanshi', label: '三式占法', glyph: '式', note: '奇门与六壬，讲究排局、课传与时空条件。' },
  { id: 'xiangfa', label: '相法', glyph: '相', note: '形神、气色与骨相，古人看人的另一套语言。' },
  { id: 'yili', label: '医理养生', glyph: '医', note: '《素问》《灵枢》为先秦医典，讲阴阳、藏象与治未病。' },
]

const BOOK_SUBJECT_MAP: Record<string, BookSubjectId> = {
  suwen: 'yili',
  lingshu: 'yili',
  'sanming-tonghui': 'ziping',
  ditiansui: 'ziping',
  'ziwei-doushu': 'ziwei',
  'meihua-yishu': 'yizhan',
  'jingshi-yizhuan': 'yizhan',
  'jiaoshi-yilin': 'yizhan',
  'qimen-yuanling': 'sanshi',
  'liuren-zhinan': 'sanshi',
  'shenxiang-tieguandao': 'xiangfa',
  'xufu-xiangfa': 'xiangfa',
}

const CATEGORY_INDEX = new Map(BOOK_CATEGORIES.map((category) => [category.id, category]))

export function bookSubjectId(bookId: string): BookSubjectId {
  return BOOK_SUBJECT_MAP[bookId] ?? 'yizhan'
}

export function getBookCategory(id: BookCategoryId): BookCategory {
  return CATEGORY_INDEX.get(id) ?? BOOK_CATEGORIES[0]!
}

export function countBooksByCategory(books: Array<{ id: string }>): Record<BookCategoryId, number> {
  const counts: Record<BookCategoryId, number> = {
    all: books.length,
    ziping: 0,
    ziwei: 0,
    yizhan: 0,
    sanshi: 0,
    xiangfa: 0,
    yili: 0,
  }
  for (const book of books) {
    counts[bookSubjectId(book.id)] += 1
  }
  return counts
}

export function filterBooksByCategory<T extends { id: string }>(books: T[], category: BookCategoryId): T[] {
  if (category === 'all') return books
  return books.filter((book) => bookSubjectId(book.id) === category)
}

export function isBookCategoryId(value: string): value is BookCategoryId {
  return BOOK_CATEGORIES.some((category) => category.id === value)
}
