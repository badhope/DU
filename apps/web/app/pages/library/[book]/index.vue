<script setup lang="ts">
interface BookMeta {
  id: string
  title: string
  author: string
  dynasty: string
  license: string
  chapters: number
  chars: number
  firstChapter: string | null
}
interface ChapterMeta {
  id: string
  title: string
  chars: number
}

const route = useRoute()
const bookId = String(route.params.book ?? '')
const { data: booksRes, error: booksError } = await useFetch<{ ok: boolean; data: { books: BookMeta[] } }>('/api/library/books')
const book = computed(() => booksRes.value?.data.books.find((item) => item.id === bookId) ?? null)

/* 章节列表：复用 chapter API 的首章响应即可拿到全书章节目录 */
const { data: firstChapterRes } = await useFetch<{
  ok: boolean
  data: { book: BookMeta; chapters: ChapterMeta[]; chapter: ChapterMeta }
}>('/api/library/chapter', {
  query: { book: bookId, chapter: computed(() => book.value?.firstChapter ?? '') },
  immediate: Boolean(book.value?.firstChapter),
})
const chapters = computed(() => firstChapterRes.value?.data.chapters ?? [])

if (!book.value && useRequestEvent()) setResponseStatus(useRequestEvent()!, 404)

useHead({
  title: computed(() => (book.value ? `${book.value.title} · 典籍` : '没有找到这部书')),
  meta: computed(() =>
    book.value
      ? [
          { name: 'description', content: `《${book.value.title}》${book.value.author || '佚名'}著，共 ${book.value.chapters} 章、${formatNumber(book.value.chars)} 字，可在线阅读与检索原文。` },
          { property: 'og:title', content: `${book.value.title} · 典籍` },
          { property: 'og:description', content: `《${book.value.title}》原文在线阅读，支持繁简归一检索与引文回查。` },
        ]
      : [{ name: 'robots', content: 'noindex' }],
  ),
})
</script>

<template>
  <div class="container">
    <div v-if="booksError || !book" class="empty-state" style="margin-top: 60px">
      <p class="eyebrow">典籍阅览室</p>
      <h1 class="page-title" style="font-size: 28px">没有找到这部书</h1>
      <p>它可能不在站内公版语料中，或书目链接有误。</p>
      <div style="margin-top: 16px"><NuxtLink to="/library" class="btn btn-primary">返回典籍阅览室</NuxtLink></div>
    </div>
    <template v-else>
      <div class="page-head">
        <p class="breadcrumb">
          <NuxtLink to="/">首页</NuxtLink><span>/</span><NuxtLink to="/library">典籍阅览室</NuxtLink><span>/</span><span>{{ book.title }}</span>
        </p>
        <div class="page-head-row">
          <div>
            <span class="book-dynasty">{{ book.dynasty || '传统典籍' }}</span>
            <h1 class="page-title">{{ book.title }}</h1>
            <p class="page-desc">{{ book.author || '佚名' }} · 共 {{ book.chapters }} 章 · {{ formatNumber(book.chars) }} 字 · {{ book.license }}</p>
          </div>
          <NuxtLink v-if="book.firstChapter" :to="`/library/${book.id}/${book.firstChapter}`" class="btn btn-primary">从第一章开始读 →</NuxtLink>
        </div>
      </div>

      <div v-if="chapters.length" class="card card-pad" style="margin-bottom: 48px">
        <h2 style="font-family: var(--font-serif); font-size: 22px; letter-spacing: 0.05em; margin-bottom: 14px">章节目录</h2>
        <div class="grid-2" style="gap: 10px">
          <NuxtLink
            v-for="chapter in chapters"
            :key="chapter.id"
            :to="`/library/${book.id}/${chapter.id}`"
            class="list-row"
            style="align-items: center"
          >
            <div class="list-row-main">
              <div class="list-row-title">{{ chapter.title }}</div>
              <div class="list-row-sub">{{ formatNumber(chapter.chars) }} 字</div>
            </div>
            <span class="tag">阅读 →</span>
          </NuxtLink>
        </div>
      </div>
    </template>
  </div>
</template>