export interface ArticleLike {
  title: string
  subtitle: string
  category: string
  summary: string
}

export interface ArticleFilter {
  category: string
  keyword: string
}

export function articleCategories(items: Array<{ category: string }>): string[] {
  return ['全部', ...new Set(items.map((item) => item.category).filter(Boolean))]
}

export function countArticlesByCategory(items: Array<{ category: string }>): Record<string, number> {
  const counts: Record<string, number> = { 全部: items.length }
  for (const item of items) {
    counts[item.category] = (counts[item.category] ?? 0) + 1
  }
  return counts
}

export function filterArticles<T extends ArticleLike>(items: T[], filter: ArticleFilter): T[] {
  const needle = filter.keyword.trim().toLowerCase()
  return items.filter((item) => {
    if (filter.category !== '全部' && item.category !== filter.category) return false
    if (!needle) return true
    return `${item.title}${item.subtitle}${item.category}${item.summary}`.toLowerCase().includes(needle)
  })
}
