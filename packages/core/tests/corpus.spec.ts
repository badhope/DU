/**
 * 阅览室数据层
 *
 * fetch 打桩指向 dist 里真实同步过去的语料，验的是
 * "断语上写的那句原文，读者在站内确实搜得到"——
 * 这是 verify-quotes 那道闸在浏览器侧的对应物。
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getChapter, getManifest, resolveBooks, searchCorpus, searchCorpusBalanced, simplifyAsync } from '@/data/corpus'
import { KNOWLEDGE_ENTRIES } from '../../shared/src/knowledge'

/**
 * 读 public/corpus 而不是 dist：public 是部署产物本身（要提交进仓库），
 * dist 得先 build 才有，把它写进测试顺序里等于给 CI 埋一个前后依赖。
 */
async function fakeFetch(input: string) {
  const path = input.replace(/^(\.\/|\/)/, '')
  const file = path.startsWith('corpus/') ? `public/${path}` : `dist/${path}`
  try {
    const body = JSON.parse(readFileSync(file, 'utf8'))
    return { ok: true, json: async () => body } as unknown as Response
  } catch {
    return { ok: false, status: 404, json: async () => ({}) } as unknown as Response
  }
}

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(fakeFetch))
})

describe('典籍阅览室数据层', () => {
  it('manifest 列出书目、篇章与字数', async () => {
    const m = await getManifest()
    expect(m.books.length).toBeGreaterThanOrEqual(12)
    expect(m.totalChars).toBeGreaterThan(1_000_000)
    const mei = m.books.find((b) => b.id === 'meihua-yishu')
    expect(mei?.title).toBe('梅花易数')
    expect(mei?.chapters).toBe(4)
    expect(mei?.files.length).toBe(1)
    expect(mei?.files[0]!.chapters.every((c) => c.chars > 0)).toBe(true)
  })

  it('繁简都能搜到：用户输入简体，原文是繁体', async () => {
    const hits = await searchCorpus('恬淡虚无', ['suwen'])
    expect(hits.length, '简体查询应命中繁体原文').toBeGreaterThan(0)
    expect(hits[0]!.snippet).toContain('恬淡虚无')
    expect(hits[0]!.book).toBe('素问')
  })

  it('书名别名：《黄帝内经》解析到站内实际分发的素问 + 灵枢', async () => {
    const m = await getManifest()
    expect(resolveBooks(m, '黄帝内经').map((b) => b.title)).toEqual(['素问', '灵枢'])
    expect(resolveBooks(m, '梅花易数').map((b) => b.id)).toEqual(['meihua-yishu'])
    // 查不到的书名必须返回空，让上层明说"站内没这本书"，而不是悄悄全域搜
    expect(resolveBooks(m, '不存在的书')).toEqual([])
  })

  it('断语引用的每句 canon 原文都能在其标定的书里搜到', async () => {
    const { STATEMENTS } = await import('@/engine/resonance')
    const canon = STATEMENTS.filter((s) => s.source?.kind === 'canon' && s.source.quote)
    expect(canon.length).toBeGreaterThanOrEqual(20)

    const m = await getManifest()
    const missing: string[] = []
    for (const s of canon) {
      const bookTitle = s.source!.book!
      const books = resolveBooks(m, bookTitle)
      if (!books.length) {
        missing.push(`${s.id}: 站内无《${bookTitle}》（补书或加 book-aliases.json 别名）`)
        continue
      }
      // 引文可能带省略号分段，逐段核
      const segs = s.source!.quote!.split(/[…]+/).map((x) => x.trim()).filter((x) => x.length >= 4)
      for (const seg of segs) {
        const hits = await searchCorpus(seg, books.map((b) => b.id), 1)
        if (!hits.length) missing.push(`${s.id}: 《${bookTitle}》里搜不到「${seg}」`)
      }
    }
    expect(missing).toEqual([])
  })

  it('标点、空白不参与匹配（同一句不同标点也算命中）', async () => {
    const a = await searchCorpus('體為己身之兆，用為應事之端。', ['meihua-yishu'], 1)
    const b = await searchCorpus('体为己身之兆用为应事之端', ['meihua-yishu'], 1)
    expect(a.length).toBe(1)
    expect(b.length).toBe(1)
  })

  it('查不到的就明说查不到，不许返回近似内容冒充', async () => {
    const hits = await searchCorpus('这句话肯定不在任何公版书里面', undefined, 5)
    expect(hits).toHaveLength(0)
  })

  it('限定时只搜指定书目，避免全书扫描', async () => {
    const all = await searchCorpus('體用', undefined, 5)
    const one = await searchCorpus('體用', ['meihua-yishu'], 5)
    expect(all.length).toBeGreaterThan(0)
    expect(one.every((h) => h.book === '梅花易数')).toBe(true)
  })

  it('均衡检索跨书分布，不会被单一长书占满', async () => {
    const hits = await searchCorpusBalanced('体用', undefined, 24)
    expect(hits.length).toBeGreaterThan(0)
    const books = new Set(hits.map((h) => h.book))
    expect(books.size, '多个书目都命中时应分布展示，而不是被第一部书占满').toBeGreaterThan(1)
    const byChapter = new Map<string, number>()
    for (const h of hits) {
      const key = `${h.book}/${h.chapterId}`
      byChapter.set(key, (byChapter.get(key) ?? 0) + 1)
    }
    expect(Math.max(...byChapter.values()), '同一章最多取两条，避免整页都是同一段').toBeLessThanOrEqual(2)
  })

  it('均衡检索限定时只搜指定书目，并保留 limit 上限', async () => {
    const one = await searchCorpusBalanced('体用', ['meihua-yishu'], 3)
    expect(one).toHaveLength(3)
    expect(one.every((h) => h.book === '梅花易数')).toBe(true)
    const all = await searchCorpusBalanced('体用', undefined, 12)
    expect(all).toHaveLength(12)
  })

  it('知识库词条的每一条古籍原文都能在标注的章节里逐字核到', async () => {
    const manifest = await getManifest()
    const bad: string[] = []
    for (const entry of KNOWLEDGE_ENTRIES) {
      if (!entry.quotes.length) bad.push(`${entry.slug}: 缺少原文出处`)
      for (const q of entry.quotes) {
        const book = manifest.books.find((b) => b.id === q.bookId)
        if (!book) {
          bad.push(`${entry.slug}: 站内无书 ${q.bookId}`)
          continue
        }
        const chapter = await getChapter(book, q.chapterId)
        if (!chapter) {
          bad.push(`${entry.slug}: 站内无章节 ${q.bookId}/${q.chapterId}`)
          continue
        }
        const plain = (await simplifyAsync(chapter.chapter.text)).replace(/[^\u4e00-\u9fff]/g, '')
        const quote = q.text.replace(/[^\u4e00-\u9fff]/g, '')
        if (!quote || !plain.includes(quote)) bad.push(`${entry.slug}: 「${q.text.slice(0, 16)}…」不在 ${q.bookId}/${q.chapterId}`)
        if (!q.text.includes(q.highlight)) bad.push(`${entry.slug}: highlight 不是原文的子串`)
      }
    }
    expect(bad).toEqual([])
  })

  it('转简体只在需要时发生，且不改数据本身', async () => {
    const { LIBRARY } = await import('@/engine/statements.library')
    const canon = LIBRARY.find((s) => s.source?.kind === 'canon' && s.source.quote)!
    const s = await simplifyAsync(canon.source!.quote!)
    expect(s.length).toBe(canon.source!.quote!.length) // 等长替换，不吞字
    if (/[⿰龘]/.test('')) throw new Error('never')
    expect(s === canon.source!.quote).toBe(false) // 确实做了繁→简
  })
  it('章节标题已替换为真实篇名，且 manifest 与正文文件顺序一致', async () => {
    const manifest = await getManifest()
    for (const book of manifest.books) {
      const seen = new Set<string>()
      for (const file of book.files) {
        const body = JSON.parse(readFileSync(resolve(process.cwd(), '../../apps/web/public/corpus/books', file.file), 'utf8')) as { chapters: Array<{ id: string; title: string; chars: number }> }
        expect(body.chapters.map((c) => c.id), `${book.id}/${file.file} 顺序应与 manifest 一致`).toEqual(file.chapters.map((c) => c.id))
        for (const chapter of file.chapters) {
          const actual = body.chapters.find((c) => c.id === chapter.id)!
          expect(actual.title, `${book.id}/${chapter.id} 标题应一致`).toBe(chapter.title)
          expect(actual.chars, `${book.id}/${chapter.id} 字数应一致`).toBe(chapter.chars)
          expect(chapter.title, `${book.id}/${chapter.id} 不应保留占位标题`).not.toMatch(/^(第\d+部分|[*／/]|欽定四庫全書|\d+$)/)
          expect(seen.has(chapter.title), `${book.id} 章节标题不应重复：${chapter.title}`).toBe(false)
          seen.add(chapter.title)
        }
      }
      expect(seen.size, `${book.id} 标题数量应等于章节数`).toBe(book.chapters)
    }
    // 正文优先：第一部是可读正文而不是提要/目录，附录统一排后
    const firstTitle = (id: string) => {
      const b = manifest.books.find((item) => item.id === id)!
      return b.files[0]!.chapters[0]!.title
    }
    expect(firstTitle('suwen')).toContain('卷一')
    expect(firstTitle('sanming-tonghui')).toContain('卷一')
    expect(firstTitle('ziwei-doushu')).toContain('卷一')
    expect(firstTitle('jingshi-yizhuan')).toContain('卷上')
    expect(firstTitle('xufu-xiangfa')).toContain('相目篇第一')
  })

})
