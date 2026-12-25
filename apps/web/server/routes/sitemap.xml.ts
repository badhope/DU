import { getManifest } from '@augur/core'
import { KNOWLEDGE_ENTRIES } from '@augur/shared'
import { getDb, articles, eq } from '@augur/db'
import { seedArticlesIfNeeded } from '../utils/articles'
import { installCorpusReader } from '../utils/corpus'

const STATIC_PATHS = ['/', '/divine', '/oracle', '/chart', '/library', '/knowledge', '/masters', '/articles', '/about']

function escapeXml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function urlEntry(base: string, path: string, lastmod?: string): string {
  const loc = `${base}${path}`
  return `  <url><loc>${escapeXml(loc)}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`
}

/** 站点地图：静态入口、已发布文章、十二部典籍与全部章节；私有页不进 sitemap */
export default defineEventHandler(async (event) => {
  setHeader(event, 'Content-Type', 'application/xml; charset=utf-8')
  setHeader(event, 'Cache-Control', 'public, max-age=3600')
  const config = useRuntimeConfig(event)
  const base = String(config.public.siteUrl || 'https://augur.badhope.top').replace(/\/+$/, '')

  const entries: string[] = STATIC_PATHS.map((path) => urlEntry(base, path))
  try {
    seedArticlesIfNeeded()
    const rows = getDb().select({ slug: articles.slug, updatedAt: articles.updatedAt }).from(articles).where(eq(articles.published, true)).all()
    for (const row of rows) {
      entries.push(urlEntry(base, `/articles/${encodeURIComponent(row.slug)}`, row.updatedAt.toISOString().slice(0, 10)))
    }
  } catch (error) {
    console.error('[sitemap] 读取文章失败：', error)
  }
  try {
    installCorpusReader()
    const manifest = await getManifest()
    for (const book of manifest.books) {
      entries.push(urlEntry(base, `/library/${encodeURIComponent(book.id)}`))
      for (const file of book.files) {
        for (const chapter of file.chapters) {
          entries.push(urlEntry(base, `/library/${encodeURIComponent(book.id)}/${encodeURIComponent(chapter.id)}`))
        }
      }
    }
  } catch (error) {
    console.error('[sitemap] 读取典籍目录失败：', error)
  }

  for (const entry of KNOWLEDGE_ENTRIES) {
    entries.push(urlEntry(base, `/knowledge/${encodeURIComponent(entry.slug)}`))
  }

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</urlset>\n`
})
