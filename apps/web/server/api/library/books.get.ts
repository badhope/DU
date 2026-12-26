import { getManifest } from '@augur/core'
import { installCorpusReader } from '../../utils/corpus'
import { apiOk } from '../../utils/response'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'cache-control', 'public, max-age=600, stale-while-revalidate=3600')
  installCorpusReader()
  const manifest = await getManifest()
  return apiOk({
    totalChars: manifest.totalChars,
    generatedFrom: manifest.generatedFrom,
    books: manifest.books.map((book) => ({
      id: book.id,
      title: book.title,
      author: book.author,
      dynasty: book.dynasty,
      license: book.license,
      chapters: book.chapters,
      chars: book.chars,
      firstChapter: book.files[0]?.chapters[0]?.id ?? null,
    })),
  })
})