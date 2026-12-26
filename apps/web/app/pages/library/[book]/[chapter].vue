<script setup lang="ts">
interface ChapterPayload {
  book: { id: string; title: string; author: string; dynasty: string; license: string }
  chapter: { id: string; title: string; chars: number; text: string }
  chapters: Array<{ id: string; title: string; chars: number }>
  prev: { id: string; title: string } | null
  next: { id: string; title: string } | null
}

const route = useRoute()
const bookId = computed(() => String(route.params.book ?? ''))
const chapterId = computed(() => String(route.params.chapter ?? ''))
const queryKeyword = computed(() => String(route.query.q ?? '').trim())
const searchBookLink = computed(() => ({
  path: '/library',
  query: {
    view: 'search',
    book: bookId.value,
    ...(queryKeyword.value ? { q: queryKeyword.value } : {}),
  },
}))
const fontSize = ref<'sm' | 'md' | 'lg'>('md')
const readerRef = ref<HTMLElement | null>(null)
const currentMatch = ref(0)
const chapterQuery = ref('')

const { data: res, error, refresh } = await useFetch<{ ok: boolean; data: ChapterPayload }>('/api/library/chapter', {
  query: computed(() => ({ book: bookId.value, chapter: chapterId.value })),
  key: computed(() => `chapter-${bookId.value}-${chapterId.value}`),
})

const data = computed(() => res.value?.data ?? null)
if ((error.value || !data.value) && useRequestEvent()) setResponseStatus(useRequestEvent()!, 404)

const filteredChapters = computed(() => {
  const list = data.value?.chapters ?? []
  const query = chapterQuery.value.trim().toLowerCase()
  if (!query) return list
  // 兼容「第二十卷」与正文标题「卷二十」两种写法；同时支持搜「附录」「辑要」等分组词
  const variants = [query, query.replace(/第(.+?)卷/g, '卷$1')]
  return list.filter((chapter) => {
    const title = chapter.title.toLowerCase()
    return variants.some((q) => title.includes(q)) || chapter.id.toLowerCase().includes(query)
  })
})

watch(
  () => [route.params.book, route.params.chapter],
  () => {
    refresh()
  },
)

const matchCount = computed(() => {
  const keyword = queryKeyword.value
  const text = data.value?.chapter.text ?? ''
  if (!keyword || !text) return 0
  try {
    return (text.match(new RegExp(escapeRegExp(keyword), 'gi')) ?? []).length
  } catch {
    return 0
  }
})

async function scrollToMatch(index: number) {
  await nextTick()
  const marks = readerRef.value?.querySelectorAll<HTMLElement>('mark')
  if (!marks?.length) return
  const safeIndex = ((index % marks.length) + marks.length) % marks.length
  currentMatch.value = safeIndex
  marks.forEach((mark, i) => mark.classList.toggle('is-current', i === safeIndex))
  marks[safeIndex]?.scrollIntoView({ block: 'center', behavior: 'instant' })
}

function stepMatch(delta: number) {
  if (matchCount.value < 1) return
  void scrollToMatch(currentMatch.value + delta)
}

watch(queryKeyword, () => {
  currentMatch.value = 0
  if (queryKeyword.value) void scrollToMatch(0)
  else readerRef.value?.querySelectorAll('mark.is-current').forEach((el) => el.classList.remove('is-current'))
})

watch(
  () => data.value?.chapter.id,
  (nextId, prevId) => {
    if (!nextId || nextId === prevId) return
    currentMatch.value = 0
    chapterQuery.value = ''
    if (queryKeyword.value) window.setTimeout(() => void scrollToMatch(0), 160)
  },
)

onMounted(() => {
  try {
    const saved = window.localStorage.getItem('augur-reader-size')
    if (saved === 'sm' || saved === 'md' || saved === 'lg') fontSize.value = saved
  } catch {}
  if (queryKeyword.value) window.setTimeout(() => void scrollToMatch(0), 160)
})

watch(fontSize, (value) => {
  try {
    window.localStorage.setItem('augur-reader-size', value)
  } catch {}
})

const paragraphs = computed(() => {
  const text = data.value?.chapter.text ?? ''
  return text
    .replace(/\r\n/g, '\n')
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
})

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function renderParagraph(text: string) {
  const safe = escapeHtml(text)
  const keyword = queryKeyword.value
  if (!keyword) return safe
  try {
    const safeKeyword = escapeHtml(keyword)
    return safe.replace(new RegExp(escapeRegExp(safeKeyword), 'gi'), (match) => `<mark>${match}</mark>`)
  } catch {
    return safe
  }
}

useHead({
  title: computed(() => (data.value ? `${data.value.chapter.title} · ${data.value.book.title}` : '没有找到这一章')),
  meta: computed(() =>
    data.value
      ? [
          { name: 'description', content: `《${data.value.book.title}》${data.value.chapter.title} 原文在线阅读。` },
          { property: 'og:title', content: `${data.value.chapter.title} · ${data.value.book.title}` },
        ]
      : [{ name: 'robots', content: 'noindex' }],
  ),
})
</script>

<template>
  <div class="container">
    <div v-if="error || !data" class="empty-state" style="margin-top: 60px">
      <p class="eyebrow">典籍阅读</p>
      <h1 class="page-title" style="font-size: 28px">没有找到这一章</h1>
      <p>章节链接可能有误，或语料尚未包含该章节。</p>
      <div style="margin-top: 16px"><NuxtLink to="/library" class="btn btn-primary">返回典籍阅览室</NuxtLink></div>
    </div>

    <div v-else class="chapter-layout" style="padding-top: 28px">
      <aside class="chapter-sidebar">
        <h4>{{ data.book.title }}</h4>
        <p class="book-sub">{{ data.book.author }} · {{ data.chapters.length }} 章</p>
        <input
          v-model="chapterQuery"
          class="input chapter-filter-input"
          type="search"
          placeholder="筛选章节，例如 第二卷 / 附录 / 序"
          aria-label="筛选章节"
        />
        <NuxtLink
          v-for="chapter in filteredChapters"
          :key="chapter.id"
          :to="`/library/${data.book.id}/${chapter.id}`"
          class="chapter-link"
          :class="{ active: chapter.id === data.chapter.id }"
        >
          <span>{{ chapter.title }}</span>
          <span>{{ formatNumber(chapter.chars) }}</span>
        </NuxtLink>
        <p v-if="!filteredChapters.length" class="form-hint chapter-toc-empty">没有匹配的章节，换个关键词试试。</p>
      </aside>

      <main class="chapter-main">
        <p class="breadcrumb">
          <NuxtLink to="/">首页</NuxtLink><span>/</span><NuxtLink to="/library">典籍阅览室</NuxtLink><span>/</span>
          <NuxtLink :to="`/library/${data.book.id}`">{{ data.book.title }}</NuxtLink><span>/</span><span>{{ data.chapter.title }}</span>
        </p>

        <details class="chapter-mobile-toc">
          <summary>
            <span>目录 · {{ data.book.title }}（{{ data.chapters.length }} 章）</span>
          </summary>
          <div class="chapter-mobile-toc-body">
            <input
              v-model="chapterQuery"
              class="input chapter-filter-input"
              type="search"
              placeholder="筛选章节，例如 第二卷 / 附录 / 序"
              aria-label="筛选章节"
            />
            <div class="chapter-toc-list">
              <NuxtLink
                v-for="chapter in filteredChapters"
                :key="chapter.id"
                :to="`/library/${data.book.id}/${chapter.id}`"
                class="chapter-link"
                :class="{ active: chapter.id === data.chapter.id }"
              >
                <span>{{ chapter.title }}</span>
                <span>{{ formatNumber(chapter.chars) }}</span>
              </NuxtLink>
              <p v-if="!filteredChapters.length" class="form-hint chapter-toc-empty">没有匹配的章节，换个关键词试试。</p>
            </div>
          </div>
        </details>

        <div class="reader-toolbar">
          <div class="font-controls">
            <span>字号</span>
            <button type="button" class="chip" :class="{ active: fontSize === 'sm' }" @click="fontSize = 'sm'">小</button>
            <button type="button" class="chip" :class="{ active: fontSize === 'md' }" @click="fontSize = 'md'">中</button>
            <button type="button" class="chip" :class="{ active: fontSize === 'lg' }" @click="fontSize = 'lg'">大</button>
          </div>
          <div class="reader-tools">
            <template v-if="queryKeyword">
              <span class="tag tag-gold">
                <span class="match-tag-label">当前高亮：</span>{{ queryKeyword }}<template v-if="matchCount"> · {{ currentMatch + 1 }} / {{ matchCount }}</template>
              </span>
              <template v-if="matchCount > 1">
                <button type="button" class="btn btn-outline btn-sm" @click="stepMatch(-1)">上一处</button>
                <button type="button" class="btn btn-outline btn-sm" @click="stepMatch(1)">下一处</button>
              </template>
            </template>
            <NuxtLink :to="searchBookLink" class="btn btn-ghost btn-sm">检索本书</NuxtLink>
          </div>
        </div>

        <article class="chapter-paper">
          <h1 class="chapter-title">{{ data.chapter.title }}</h1>
          <p class="chapter-sub">
            《{{ data.book.title }}》 · {{ data.book.author }} · {{ formatNumber(data.chapter.chars) }} 字 · {{ data.book.license }}
          </p>
          <div ref="readerRef" class="classical-text" :class="`size-${fontSize}`">
            <p v-for="(paragraph, index) in paragraphs" :key="index" v-html="renderParagraph(paragraph)" />
          </div>
          <div class="chapter-pager">
            <NuxtLink v-if="data.prev" :to="`/library/${data.book.id}/${data.prev.id}`" class="btn btn-outline btn-sm">
              ← {{ data.prev.title }}
            </NuxtLink>
            <span v-else />
            <NuxtLink v-if="data.next" :to="`/library/${data.book.id}/${data.next.id}`" class="btn btn-outline btn-sm">
              {{ data.next.title }} →
            </NuxtLink>
          </div>
        </article>
      </main>

      <div v-if="queryKeyword && matchCount" class="match-fab no-print" role="group" aria-label="检索命中导航">
        <span class="match-fab-count">“{{ queryKeyword }}” <strong>{{ currentMatch + 1 }} / {{ matchCount }}</strong></span>
        <template v-if="matchCount > 1">
          <button type="button" @click="stepMatch(-1)">上一处</button>
          <button type="button" @click="stepMatch(1)">下一处</button>
        </template>
      </div>
    </div>
  </div>
</template>