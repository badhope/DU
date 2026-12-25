import { describe, expect, it } from 'vitest'
import {
  KNOWLEDGE_CATEGORIES,
  KNOWLEDGE_CATEGORY_IDS,
  KNOWLEDGE_ENTRIES,
  getKnowledgeCategory,
  getKnowledgeEntry,
  knowledgeSourceLabel,
} from '../../../packages/shared/src/index'
import { countKnowledgeByCategory, filterKnowledgeEntries, getKnowledgeNeighbors } from '../app/utils/knowledge'

const ARTICLE_SLUGS = new Set([
  'how-to-ask-a-good-question',
  'library-reading-guide',
  'meihua-tiyong-and-change',
  'read-bazi-from-structure',
  'three-systems-boundaries',
  'what-divination-cannot-answer',
  'why-ledger-matters',
])

describe('知识库数据契约', () => {
  it('词条 slug 唯一、分类合法、核心字段齐全', () => {
    const slugs = KNOWLEDGE_ENTRIES.map((entry) => entry.slug)
    expect(new Set(slugs).size).toBe(slugs.length)
    expect(KNOWLEDGE_ENTRIES.length).toBeGreaterThanOrEqual(12)
    expect(KNOWLEDGE_CATEGORIES.map((c) => c.id)).toEqual([...KNOWLEDGE_CATEGORY_IDS])

    for (const entry of KNOWLEDGE_ENTRIES) {
      expect(KNOWLEDGE_CATEGORY_IDS).toContain(entry.category)
      expect(entry.title.length).toBeGreaterThan(0)
      expect(entry.oneLine.length).toBeGreaterThan(8)
      expect(entry.summary.length).toBeGreaterThan(30)
      expect(entry.keyPoints.length).toBeGreaterThanOrEqual(3)
      expect(entry.quotes.length).toBeGreaterThanOrEqual(1)
      expect(entry.misread.length).toBeGreaterThan(10)
      expect(entry.searchTerms.length).toBeGreaterThan(0)
    }
  })

  it('每个分类至少有一条词条，引文出处能转成可读书名', () => {
    const counts = countKnowledgeByCategory(KNOWLEDGE_ENTRIES)
    expect(counts.all).toBe(KNOWLEDGE_ENTRIES.length)
    for (const id of KNOWLEDGE_CATEGORY_IDS) {
      expect(counts[id], `分类 ${id} 不应为空`).toBeGreaterThan(0)
    }
    for (const entry of KNOWLEDGE_ENTRIES) {
      for (const quote of entry.quotes) {
        const label = knowledgeSourceLabel(quote)
        expect(label).toMatch(/^《.+》/)
        expect(label).not.toContain('ch')
      }
    }
  })

  it('相关词条与延伸文章都指向真实存在的内容', () => {
    for (const entry of KNOWLEDGE_ENTRIES) {
      for (const slug of entry.related) {
        expect(getKnowledgeEntry(slug), `${entry.slug} 的相关词条 ${slug}`).toBeTruthy()
        expect(slug).not.toBe(entry.slug)
      }
      for (const slug of entry.articleSlugs) {
        expect(ARTICLE_SLUGS.has(slug), `${entry.slug} 引用了不存在的文章 ${slug}`).toBe(true)
      }
      expect(getKnowledgeCategory(entry.category).label.length).toBeGreaterThan(0)
    }
  })
})

describe('知识库筛选工具', () => {
  it('按分类筛选并保留原有顺序', () => {
    const bazi = filterKnowledgeEntries(KNOWLEDGE_ENTRIES, { category: 'bazi' })
    expect(bazi.length).toBeGreaterThan(0)
    expect(bazi.every((entry) => entry.category === 'bazi')).toBe(true)
    const expected = KNOWLEDGE_ENTRIES.filter((entry) => entry.category === 'bazi').map((entry) => entry.slug)
    expect(bazi.map((entry) => entry.slug)).toEqual(expected)
  })

  it('关键词能搜到标题、别名与正文解释，空关键词返回全部', () => {
    expect(filterKnowledgeEntries(KNOWLEDGE_ENTRIES, { query: '   ' })).toHaveLength(KNOWLEDGE_ENTRIES.length)
    expect(filterKnowledgeEntries(KNOWLEDGE_ENTRIES, { query: '四化' }).map((entry) => entry.slug)).toContain('ziwei-sihua')
    expect(filterKnowledgeEntries(KNOWLEDGE_ENTRIES, { query: '治未病' }).map((entry) => entry.slug)).toContain('yili-zhiweibing')
    expect(filterKnowledgeEntries(KNOWLEDGE_ENTRIES, { query: '一定不在知识库里的冷门词' })).toHaveLength(0)
  })

  it('分类与关键词同时生效', () => {
    const combo = filterKnowledgeEntries(KNOWLEDGE_ENTRIES, { category: 'meihua', query: '动爻' })
    expect(combo.map((entry) => entry.slug)).toEqual(['meihua-dongyao'])
    expect(filterKnowledgeEntries(KNOWLEDGE_ENTRIES, { category: 'bazi', query: '动爻' })).toHaveLength(0)
  })

  it('相邻词条正确且首尾不越界', () => {
    const first = getKnowledgeNeighbors(KNOWLEDGE_ENTRIES, KNOWLEDGE_ENTRIES[0]!.slug)
    expect(first.prev).toBeNull()
    expect(first.next?.slug).toBe(KNOWLEDGE_ENTRIES[1]!.slug)
    const last = getKnowledgeNeighbors(KNOWLEDGE_ENTRIES, KNOWLEDGE_ENTRIES[KNOWLEDGE_ENTRIES.length - 1]!.slug)
    expect(last.next).toBeNull()
    expect(last.prev?.slug).toBe(KNOWLEDGE_ENTRIES[KNOWLEDGE_ENTRIES.length - 2]!.slug)
    expect(getKnowledgeNeighbors(KNOWLEDGE_ENTRIES, 'missing-entry')).toEqual({ prev: null, next: null })
  })
})