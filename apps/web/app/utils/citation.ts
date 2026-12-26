export interface CitationBookOption {
  id: string
  title: string
}

/** 书名 → 阅览室书目 id；别名（如「黄帝内经」）不在表内时退回全库检索 */
export function citationBookMap(books: CitationBookOption[]): Record<string, string> {
  const map: Record<string, string> = {}
  for (const book of books) {
    if (book.id && book.title) map[book.title] = book.id
  }
  return map
}

/**
 * 把引文压成适合全文检索的短查询：优先取省略号分段里最长的一段，
 * 去掉标点与空白，最多 24 个汉字，避免整段断语超过检索上限或匹配不到。
 */
export function citationSearchQuery(text: string): string {
  const segments = text
    .split(/[…]+/)
    .map((part) => part.replace(/[^\u3400-\u9fffA-Za-z0-9]/g, ''))
    .filter((part) => part.length >= 2)
  const best = segments.sort((a, b) => b.length - a.length)[0]
  return (best ?? text.replace(/[^\u3400-\u9fffA-Za-z0-9]/g, '')).slice(0, 24)
}

/** 单条古籍引文的回查链接：限定书目 + 原文短句，落到阅览室搜索结果页 */
export function citationHref(book: string, text: string, bookIds: Record<string, string>): string {
  const params = new URLSearchParams({ view: 'search' })
  const bookId = bookIds[book]
  if (bookId) params.set('book', bookId)
  const q = citationSearchQuery(text)
  if (q) params.set('q', q)
  return `/library?${params.toString()}`
}
