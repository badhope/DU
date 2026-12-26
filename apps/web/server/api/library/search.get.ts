import { getManifest, searchCorpusBalanced, resolveBooks } from '@augur/core'
import { cleanChapterTitle } from '../../utils/chapter-nav'
import { installCorpusReader } from '../../utils/corpus'
import { apiFail, apiOk } from '../../utils/response'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'cache-control', 'public, max-age=60, stale-while-revalidate=300')
  installCorpusReader()
  const query = getQuery(event)
  const q = String(query.q ?? '').trim()
  const book = String(query.book ?? '').trim()
  if (q.length < 2) apiFail(400, 'QUERY_TOO_SHORT', '请至少输入两个字再检索')
  if (q.length > 80) apiFail(400, 'QUERY_TOO_LONG', '检索词请控制在 80 字以内')

  const manifest = await getManifest()
  // 书目既可传站内 id，也可传书名或别名（如「黄帝内经」）；传了却解析不到时必须明说，不能悄悄退回全域检索
  const byId = book ? manifest.books.filter((item) => item.id === book) : []
  const resolved = byId.length ? byId : book ? resolveBooks(manifest, book) : []
  if (book && !resolved.length) apiFail(400, 'BOOK_NOT_FOUND', `站内没有找到《${book}》`)
  const ids = book ? resolved.map((item) => item.id) : undefined
  const limit = Math.min(Math.max(Number(query.limit ?? 30), 1), 60)
  const hits = await searchCorpusBalanced(q, ids, limit)
  const bookByTitle = new Map(manifest.books.map((item) => [item.title, item]))
  const displayTitles = new Map<string, string>()
  for (const item of manifest.books) {
    const ordered = item.files.flatMap((file) => file.chapters)
    ordered.forEach((chapter, index) => {
      displayTitles.set(`${item.id}:${chapter.id}`, cleanChapterTitle(chapter.title, index))
    })
  }
  return apiOk({
    query: q,
    count: hits.length,
    hits: hits.map((hit) => {
      const meta = bookByTitle.get(hit.book)
      return {
        book: hit.book,
        bookId: meta?.id ?? null,
        chapter: meta ? (displayTitles.get(`${meta.id}:${hit.chapterId}`) ?? hit.chapter) : hit.chapter,
        chapterId: hit.chapterId,
        snippet: hit.snippet,
      }
    }),
  })
})