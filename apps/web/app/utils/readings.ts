export type ReadingSort = 'newest' | 'oldest'

export interface ReadingRowLike {
  id: string
  question: string
  domain: string
  createdAt: string
}

function timeOf(value: string): number {
  const time = Date.parse(value)
  return Number.isNaN(time) ? 0 : time
}

/** 按领域筛选并在问事标题中做不区分大小写的关键词匹配；domain 为 all 时不限领域。 */
export function filterReadingRows<T extends ReadingRowLike>(rows: T[], domain: string, query: string): T[] {
  const term = query.trim().toLowerCase()
  return rows.filter((row) => {
    if (domain !== 'all' && row.domain !== domain) return false
    if (!term) return true
    return row.question.toLowerCase().includes(term)
  })
}

/** 返回新数组，不修改原列表。 */
export function sortReadingRows<T extends ReadingRowLike>(rows: T[], sort: ReadingSort): T[] {
  const list = [...rows]
  list.sort((a, b) => (sort === 'newest' ? timeOf(b.createdAt) - timeOf(a.createdAt) : timeOf(a.createdAt) - timeOf(b.createdAt)))
  return list
}

export function queryReadingRows<T extends ReadingRowLike>(
  rows: T[],
  options: { domain: string; query: string; sort: ReadingSort },
): T[] {
  return sortReadingRows(filterReadingRows(rows, options.domain, options.query), options.sort)
}
