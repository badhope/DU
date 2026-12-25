import type { KnowledgeCategoryId, KnowledgeEntry } from '@augur/shared'

export type KnowledgeFilterCategory = KnowledgeCategoryId | 'all'

export interface KnowledgeFilterOptions {
  category?: KnowledgeFilterCategory
  query?: string
}

function needleOf(value: string): string {
  return value.trim().toLowerCase()
}

/** 词条检索：标题、别名、一句话、摘要、要点与误读都能被搜到；纯函数，方便单测 */
export function filterKnowledgeEntries(entries: KnowledgeEntry[], options: KnowledgeFilterOptions = {}): KnowledgeEntry[] {
  const category = options.category ?? 'all'
  const needle = needleOf(options.query ?? '')
  return entries.filter((entry) => {
    if (category !== 'all' && entry.category !== category) return false
    if (!needle) return true
    const haystack = [
      entry.title,
      entry.subtitle,
      entry.oneLine,
      entry.summary,
      entry.misread,
      ...entry.aliases,
      ...entry.keyPoints,
      ...entry.searchTerms,
    ]
      .join('\n')
      .toLowerCase()
    return haystack.includes(needle)
  })
}

export function countKnowledgeByCategory(entries: KnowledgeEntry[]): Record<KnowledgeFilterCategory, number> {
  const counts = { all: entries.length } as Record<KnowledgeFilterCategory, number>
  for (const entry of entries) {
    counts[entry.category] = (counts[entry.category] ?? 0) + 1
  }
  return counts
}

/** 相邻词条：用于详情页上一篇 / 下一篇 */
export function getKnowledgeNeighbors(entries: KnowledgeEntry[], slug: string): {
  prev: KnowledgeEntry | null
  next: KnowledgeEntry | null
} {
  const index = entries.findIndex((entry) => entry.slug === slug)
  if (index < 0) return { prev: null, next: null }
  return {
    prev: index > 0 ? entries[index - 1]! : null,
    next: index < entries.length - 1 ? entries[index + 1]! : null,
  }
}