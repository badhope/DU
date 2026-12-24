import { getManifest, searchCorpus, resolveBooks } from '@tianjitai/core'
import { installCorpusReader } from '../../utils/corpus'
import { apiFail, apiOk } from '../../utils/response'

export default defineEventHandler(async (event) => {
  installCorpusReader()
  const query = getQuery(event)
  const q = String(query.q ?? '').trim()
  const book = String(query.book ?? '').trim()
  if (q.length < 2) apiFail(400, 'QUERY_TOO_SHORT', '请至少输入两个字再检索')
  if (q.length > 80) apiFail(400, 'QUERY_TOO_LONG', '检索词请控制在 80 字以内')

  const manifest = await getManifest()
  const ids = book ? resolveBooks(manifest, book).map((item) => item.id) : undefined
  const limit = Math.min(Math.max(Number(query.limit ?? 30), 1), 60)
  const hits = await searchCorpus(q, ids, limit)
  const bookByTitle = new Map(manifest.books.map((item) => [item.title, item]))
  return apiOk({
    query: q,
    count: hits.length,
    hits: hits.map((hit) => {
      const meta = bookByTitle.get(hit.book)
      return {
        book: hit.book,
        bookId: meta?.id ?? null,
        chapter: hit.chapter,
        chapterId: hit.chapterId,
        snippet: hit.snippet,
      }
    }),
  })
})