export type LedgerFilter = 'all' | 'pending' | 'overdue' | 'hit' | 'miss' | 'unknown'
export type LedgerSort = 'dueAsc' | 'dueDesc' | 'newest' | 'oldest'

export interface LedgerRowLike {
  id: string
  masterName: string
  text: string
  question: string | null
  horizon: 'short' | 'mid' | 'long'
  createdAt: string
  dueAt: string
  status: 'pending' | 'hit' | 'miss' | 'unknown'
  overdue: boolean
}

function matchesFilter(row: LedgerRowLike, filter: LedgerFilter): boolean {
  if (filter === 'all') return true
  if (filter === 'overdue') return row.overdue
  return row.status === filter
}

/** 按状态筛选，并在断言原文、问事标题与先生名中做不区分大小写的关键词匹配。 */
export function filterLedgerRows<T extends LedgerRowLike>(rows: T[], filter: LedgerFilter, query: string): T[] {
  const term = query.trim().toLowerCase()
  return rows.filter((row) => {
    if (!matchesFilter(row, filter)) return false
    if (!term) return true
    const haystack = [row.text, row.question ?? '', row.masterName].join('\n').toLowerCase()
    return haystack.includes(term)
  })
}

function timeOf(value: string): number {
  const time = Date.parse(value)
  return Number.isNaN(time) ? 0 : time
}

/** 返回新数组，不修改原列表。 */
export function sortLedgerRows<T extends LedgerRowLike>(rows: T[], sort: LedgerSort): T[] {
  const list = [...rows]
  list.sort((a, b) => {
    if (sort === 'dueAsc') return timeOf(a.dueAt) - timeOf(b.dueAt)
    if (sort === 'dueDesc') return timeOf(b.dueAt) - timeOf(a.dueAt)
    if (sort === 'newest') return timeOf(b.createdAt) - timeOf(a.createdAt)
    return timeOf(a.createdAt) - timeOf(b.createdAt)
  })
  return list
}

export function queryLedgerRows<T extends LedgerRowLike>(
  rows: T[],
  options: { filter: LedgerFilter; query: string; sort: LedgerSort },
): T[] {
  return sortLedgerRows(filterLedgerRows(rows, options.filter, options.query), options.sort)
}
