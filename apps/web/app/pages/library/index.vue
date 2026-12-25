<script setup lang="ts">
import { KNOWLEDGE_ENTRIES, getKnowledgeCategory } from '@augur/shared'
import { filterKnowledgeEntries } from '~/utils/knowledge'

useHead({
  title: '典籍阅览室 · 十二部公版古籍',
  meta: [{ name: 'description', content: 'Augur 收录十二部公版古籍全文，支持繁简归一检索、书目筛选、章节阅读与引文回查。' }],
})

interface BookItem {
  id: string
  title: string
  author: string
  dynasty: string
  license: string
  chapters: number
  chars: number
  firstChapter: string | null
}
interface SearchHit {
  book: string
  bookId: string | null
  chapter: string
  chapterId: string
  snippet: string
}

const route = useRoute()
const router = useRouter()
const { data: booksRes } = await useFetch<{ ok: boolean; data: { totalChars: number; books: BookItem[] } }>('/api/library/books')
const books = computed(() => booksRes.value?.data.books ?? [])
const totalChars = computed(() => booksRes.value?.data.totalChars ?? 0)

const q = ref(String(route.query.q ?? ''))
const bookFilter = ref(String(route.query.book ?? ''))
const searchedQuery = ref('')
const searchedBook = ref('')
const hits = ref<SearchHit[]>([])
const searching = ref(false)
const searchError = ref('')
const hasSearched = ref(false)

const popularTerms = ['体用', '用神', '治未病', '动爻', '五行生克', '恬淡虚无']

const selectedBookTitle = computed(() => books.value.find((item) => item.id === bookFilter.value)?.title ?? '')
const resultBookCount = computed(() => new Set(hits.value.map((hit) => hit.book)).size)
const matchedKnowledge = computed(() => {
  if (!hasSearched.value || !searchedQuery.value) return []
  return filterKnowledgeEntries(KNOWLEDGE_ENTRIES, { query: searchedQuery.value }).slice(0, 3)
})

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function highlight(text: string, keyword: string) {
  const safe = escapeHtml(text)
  if (!keyword.trim()) return safe
  const safeKeyword = escapeHtml(keyword.trim())
  try {
    return safe.replace(new RegExp(escapeRegExp(safeKeyword), 'gi'), (match) => `<mark>${match}</mark>`)
  } catch {
    return safe
  }
}

async function runSearch(keyword = q.value) {
  const clean = keyword.trim()
  if (clean.length < 2) {
    searchError.value = '请至少输入两个字，例如「体用」「用神」「治未病」'
    hits.value = []
    hasSearched.value = false
    return
  }
  searching.value = true
  searchError.value = ''
  const book = bookFilter.value
  try {
    const res = await $fetch<{ ok: boolean; data: { query: string; hits: SearchHit[] } }>('/api/library/search', {
      query: { q: clean, limit: 30, ...(book ? { book } : {}) },
    })
    searchedQuery.value = res.data.query
    searchedBook.value = book
    hits.value = res.data.hits
    hasSearched.value = true
    const nextQuery: Record<string, string> = { q: clean }
    if (book) nextQuery.book = book
    router.replace({ query: nextQuery })
  } catch (error) {
    searchError.value = errorMessage(error, '检索失败，请稍后再试')
    hits.value = []
  } finally {
    searching.value = false
  }
}

function onBookChange() {
  if (q.value.trim().length >= 2) {
    runSearch(q.value)
    return
  }
  router.replace({ query: bookFilter.value ? { book: bookFilter.value } : {} })
}

function chooseTerm(term: string) {
  q.value = term
  runSearch(term)
}

function clearSearch() {
  q.value = ''
  bookFilter.value = ''
  hits.value = []
  hasSearched.value = false
  searchError.value = ''
  searchedQuery.value = ''
  searchedBook.value = ''
  router.replace({ query: {} })
}

onMounted(() => {
  if (q.value.trim().length >= 2) runSearch(q.value)
})
</script>

<template>
  <div class="container">
    <div class="page-head">
      <p class="breadcrumb"><NuxtLink to="/">首页</NuxtLink><span>/</span><span>典籍阅览室</span></p>
      <div class="page-head-row">
        <div>
          <h1 class="page-title">典籍阅览室</h1>
          <p class="page-desc">
            十二部公版古籍，共 {{ formatNumber(totalChars) }} 字。不是摘句装饰，而是每条解读都能回查的原文底座。第一次读，可以先看
            <NuxtLink to="/knowledge" class="library-inline-link">知识库的术语地图</NuxtLink>，再回来搜原文。
          </p>
        </div>
        <div class="library-head-actions">
          <span class="tag tag-gold">{{ books.length }} 部 · 全文</span>
          <NuxtLink to="/knowledge" class="btn btn-outline btn-sm">知识库 · 术语地图 →</NuxtLink>
        </div>
      </div>

      <form class="library-search" @submit.prevent="runSearch()">
        <input v-model="q" class="input" type="search" placeholder="检索古籍原文：例如 体用、用神、治未病、月令" aria-label="检索古籍原文" />
        <button type="submit" class="btn btn-primary" :disabled="searching">{{ searching ? '检索中…' : '全文检索' }}</button>
        <button v-if="hasSearched || bookFilter" type="button" class="btn btn-outline" @click="clearSearch">清除</button>
      </form>

      <div class="library-search-tools">
        <label class="library-book-select">
          <span>检索范围</span>
          <select v-model="bookFilter" class="select library-book-select-input" aria-label="选择检索书目" @change="onBookChange">
            <option value="">全部书目</option>
            <option v-for="book in books" :key="book.id" :value="book.id">{{ book.title }}</option>
          </select>
        </label>
        <div class="library-try">
          <span>试试</span>
          <button v-for="term in popularTerms" :key="term" type="button" class="library-try-chip" @click="chooseTerm(term)">
            {{ term }}
          </button>
        </div>
      </div>
      <p class="form-hint" style="margin-top: 8px">
        检索会自动做繁简归一与去标点匹配；结果按书目均衡展示，命中后显示原句上下文与章节入口。
        <template v-if="selectedBookTitle && !hasSearched">当前已限定《{{ selectedBookTitle }}》，输入关键词开始检索。</template>
      </p>
      <p v-if="searchError" class="status-message error" style="margin-top: 12px">{{ searchError }}</p>
    </div>

    <!-- 搜索结果 -->
    <section v-if="hasSearched" class="section-tight" style="padding-top: 0">
      <div class="section-head" style="margin-bottom: 14px">
        <div>
          <p class="eyebrow">检索结果</p>
          <h2 class="section-title" style="font-size: 24px">
            <template v-if="searchedBook && books.find((item) => item.id === searchedBook)">
              在《{{ books.find((item) => item.id === searchedBook)?.title }}》中检索“{{ searchedQuery }}”
            </template>
            <template v-else>“{{ searchedQuery }}” 共命中 {{ hits.length }} 处</template>
          </h2>
          <p v-if="hits.length" class="library-result-meta">
            <template v-if="searchedBook && books.find((item) => item.id === searchedBook)">共 {{ hits.length }} 处 · </template>
            覆盖 {{ resultBookCount }} 部书，按书目均衡展示前 {{ hits.length }} 处
          </p>
        </div>
      </div>

      <div v-if="matchedKnowledge.length" class="library-knowledge-hint">
        <div class="library-knowledge-head">
          <span class="library-knowledge-label"><AugurIcon name="spark" /> 知识库里有相关词条</span>
          <NuxtLink to="/knowledge" class="library-knowledge-all">查看全部 →</NuxtLink>
        </div>
        <div class="library-knowledge-list">
          <NuxtLink
            v-for="entry in matchedKnowledge"
            :key="entry.slug"
            :to="`/knowledge/${entry.slug}`"
            class="library-knowledge-item"
            :data-category="entry.category"
          >
            <span class="library-knowledge-glyph">{{ getKnowledgeCategory(entry.category).glyph }}</span>
            <div>
              <strong>{{ entry.title }}</strong>
              <span>{{ entry.subtitle }}</span>
            </div>
            <AugurIcon name="arrow" />
          </NuxtLink>
        </div>
      </div>

      <div v-if="hits.length" class="search-results-list">
        <NuxtLink
          v-for="(hit, index) in hits"
          :key="index"
          :to="hit.bookId ? `/library/${hit.bookId}/${hit.chapterId}?q=${encodeURIComponent(searchedQuery)}` : '/library'"
          class="search-hit"
        >
          <div class="search-hit-top">
            <div>
              <span class="search-hit-book">《{{ hit.book }}》</span>
              <span class="search-hit-chapter">{{ hit.chapter }}</span>
            </div>
            <span class="tag">打开章节 →</span>
          </div>
          <p class="search-snippet" v-html="highlight(hit.snippet, searchedQuery)" />
        </NuxtLink>
      </div>
      <div v-else class="empty-state">
        <strong>没有检索到原文</strong>
        <p>
          <template v-if="searchedBook">《{{ books.find((item) => item.id === searchedBook)?.title }}》里没有找到这个说法，可以切换到“全部书目”再试。</template>
          <template v-else>古籍用词与现代口语不同。试试更短的术语，或换一个字序：例如「用神」「体用」「治未病」。</template>
        </p>
        <div class="library-empty-actions">
          <button v-if="searchedBook" type="button" class="btn btn-outline btn-sm" @click="bookFilter = ''; onBookChange()">切换到全部书目</button>
          <NuxtLink to="/knowledge" class="btn btn-primary btn-sm">去知识库查术语</NuxtLink>
        </div>
      </div>
    </section>

    <!-- 书目 -->
    <section class="section-tight" :style="hasSearched ? 'padding-top:0' : ''">
      <div class="section-head">
        <div>
          <p class="eyebrow">书目总览</p>
          <h2 class="section-title" style="font-size: 26px">{{ books.length }} 部书，从哪本读起</h2>
        </div>
      </div>
      <div class="books-grid">
        <NuxtLink
          v-for="book in books"
          :key="book.id"
          :to="book.firstChapter ? `/library/${book.id}/${book.firstChapter}` : `/library/${book.id}`"
          class="book-card"
        >
          <span class="book-dynasty">{{ book.dynasty || '传统典籍' }}</span>
          <h3>{{ book.title }}</h3>
          <span class="book-author">{{ book.author || '佚名' }}</span>
          <div class="book-meta">
            <span>{{ book.chapters }} 章</span>
            <span>{{ formatNumber(book.chars) }} 字</span>
          </div>
        </NuxtLink>
      </div>
    </section>
  </div>
</template>