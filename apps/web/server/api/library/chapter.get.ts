import { getChapter, getManifest } from '@augur/core'
import { cleanChapterTitle } from '../../utils/chapter-nav'
import { installCorpusReader } from '../../utils/corpus'
import { apiFail, apiOk } from '../../utils/response'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'cache-control', 'public, max-age=600, stale-while-revalidate=3600')
  installCorpusReader()
  const query = getQuery(event)
  const bookId = String(query.book ?? '').trim()
  const chapterId = String(query.chapter ?? '').trim()
  if (!bookId || !chapterId) apiFail(400, 'MISSING_PARAM', '缺少书目或章节参数')

  const manifest = await getManifest()
  const book = manifest.books.find((item) => item.id === bookId)
  if (!book) apiFail(404, 'BOOK_NOT_FOUND', '没有找到这部书')

  const result = await getChapter(book, chapterId)
  if (!result) apiFail(404, 'CHAPTER_NOT_FOUND', '没有找到这一章')

  // 语料在入库时已按真实卷次/篇次与附录顺序整理，manifest 顺序即阅读顺序
  const flat = book.files.flatMap((file) => file.chapters)
  const index = flat.findIndex((item) => item.id === chapterId)
  const orderedIndex = Math.max(index, 0)
  const prev = index > 0 ? { id: flat[index - 1]!.id, title: cleanChapterTitle(flat[index - 1]!.title, index - 1) } : null
  const next = index >= 0 && index < flat.length - 1 ? { id: flat[index + 1]!.id, title: cleanChapterTitle(flat[index + 1]!.title, index + 1) } : null

  return apiOk({
    book: { id: book.id, title: book.title, author: book.author, dynasty: book.dynasty, license: book.license },
    chapter: {
      id: result.chapter.id,
      title: cleanChapterTitle(result.chapter.title, orderedIndex),
      chars: result.chapter.chars,
      text: result.chapter.text,
    },
    chapters: flat.map((item, chapterIndex) => ({ id: item.id, title: cleanChapterTitle(item.title, chapterIndex), chars: item.chars })),
    prev,
    next,
  })
})