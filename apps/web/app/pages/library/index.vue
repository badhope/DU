<script setup lang="ts">
useHead({
  title: '典籍阅览室 · 十二部公版古籍',
  meta: [{ name: 'description', content: 'Augur 收录十二部公版古籍全文，支持繁简归一检索、章节阅读与引文回查。' }],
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
const searchedQuery = ref('')
const hits = ref<SearchHit[]>([])
const searching = ref(false)
const searchError = ref('')
const hasSearched = ref(false)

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
    searchError.value = '请至少输入两个字，例如「体用」「十神」「四化」'
    hits.value = []
    hasSearched.value = false
    return
  }
  searching.value = true
  searchError.value = ''
  try {
    const res = await $fetch<{ ok: boolean; data: { query: string; hits: SearchHit[] } }>('/api/library/search', {
      query: { q: clean, limit: 30 },
    })
    searchedQuery.value = res.data.query
    hits.value = res.data.hits
    hasSearched.value = true
    router.replace({ query: { ...route.query, q: clean } })
  } catch (error) {
    searchError.value = errorMessage(error, '检索失败，请稍后再试')
    hits.value = []
  } finally {
    searching.value = false
  }
}

function clearSearch() {
  q.value = ''
  hits.value = []
  hasSearched.value = false
  searchError.value = ''
  searchedQuery.value = ''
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
            十二部公版古籍，共 {{ formatNumber(totalChars) }} 字。不是摘句装饰，而是每条解读都能回查的原文底座。搜不到现代原话时，试试术语：体用、十神、四化、月令。
          </p>
        </div>
        <div class="tag tag-gold">{{ books.length }} 部 · 全文</div>
      </div>

      <form class="library-search" @submit.prevent="runSearch()">
        <input v-model="q" class="input" type="search" placeholder="检索古籍原文：例如 体用、伤官见官、四化、月令" aria-label="检索古籍原文" />
        <button type="submit" class="btn btn-primary" :disabled="searching">{{ searching ? '检索中…' : '全文检索' }}</button>
        <button v-if="hasSearched" type="button" class="btn btn-outline" @click="clearSearch">清除</button>
      </form>
      <p class="form-hint" style="margin-top: 8px">检索会自动做繁简归一与去标点匹配，命中后显示原句上下文与章节入口。</p>
      <p v-if="searchError" class="status-message error" style="margin-top: 12px">{{ searchError }}</p>
    </div>

    <!-- 搜索结果 -->
    <section v-if="hasSearched" class="section-tight" style="padding-top: 0">
      <div class="section-head" style="margin-bottom: 14px">
        <div>
          <p class="eyebrow">检索结果</p>
          <h2 class="section-title" style="font-size: 24px">“{{ searchedQuery }}” 共命中 {{ hits.length }} 处</h2>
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
        <p>古籍用词与现代口语不同。试试更短的术语，或换一个字序：例如「伤官」「体用」「四化」。</p>
      </div>
    </section>

    <!-- 书目 -->
    <section class="section-tight" :style="hasSearched ? 'padding-top:0' : ''">
      <div class="section-head">
        <div>
          <p class="eyebrow">书目总览</p>
          <h2 class="section-title" style="font-size: 26px">十二部书，从哪本读起</h2>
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