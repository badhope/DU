import { getDb, articles, eq, and, ne, asc } from '@augur/db'
import { seedArticlesIfNeeded } from '../../utils/articles'
import { apiFail, apiOk } from '../../utils/response'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'cache-control', 'public, max-age=300, stale-while-revalidate=3600')
  seedArticlesIfNeeded()
  const slug = getRouterParam(event, 'slug')
  if (!slug) apiFail(400, 'MISSING_SLUG', '缺少文章标识')
  const db = getDb()
  const row = db.select().from(articles).where(eq(articles.slug, slug)).get()
  if (!row || !row.published) apiFail(404, 'ARTICLE_NOT_FOUND', '没有找到这篇文章')
  const related = db
    .select({
      slug: articles.slug,
      title: articles.title,
      subtitle: articles.subtitle,
      category: articles.category,
      summary: articles.summary,
    })
    .from(articles)
    .where(and(eq(articles.published, true), ne(articles.slug, slug)))
    .orderBy(asc(articles.sort))
    .limit(4)
    .all()
  return apiOk({
    article: {
      slug: row.slug,
      title: row.title,
      subtitle: row.subtitle,
      category: row.category,
      summary: row.summary,
      content: row.content,
      readMinutes: row.readMinutes,
      updatedAt: row.updatedAt.toISOString(),
    },
    related,
  })
})