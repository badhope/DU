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
const fontSize = ref<'sm' | 'md' | 'lg'>('md')

const { data: res, error, refresh } = await useFetch<{ ok: boolean; data: ChapterPayload }>('/api/library/chapter', {
  query: computed(() => ({ book: bookId.value, chapter: chapterId.value })),
  key: computed(() => `chapter-${bookId.value}-${chapterId.value}`),
})

watch(
  () => [route.params.book, route.params.chapter],
  () => {
    refresh()
  },
)

const data = computed(() => res.value?.data ?? null)
if ((error.value || !data.value) && useRequestEvent()) setResponseStatus(useRequestEvent()!, 404)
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
        <NuxtLink
          v-for="chapter in data.chapters"
          :key="chapter.id"
          :to="`/library/${data.book.id}/${chapter.id}`"
          class="chapter-link"
          :class="{ active: chapter.id === data.chapter.id }"
        >
          <span>{{ chapter.title }}</span>
          <span>{{ formatNumber(chapter.chars) }}</span>
        </NuxtLink>
      </aside>

      <main class="chapter-main">
        <p class="breadcrumb">
          <NuxtLink to="/">首页</NuxtLink><span>/</span><NuxtLink to="/library">典籍阅览室</NuxtLink><span>/</span>
          <NuxtLink :to="`/library/${data.book.id}`">{{ data.book.title }}</NuxtLink><span>/</span><span>{{ data.chapter.title }}</span>
        </p>

        <div class="reader-toolbar">
          <div class="font-controls">
            <span>字号</span>
            <button type="button" class="chip" :class="{ active: fontSize === 'sm' }" @click="fontSize = 'sm'">小</button>
            <button type="button" class="chip" :class="{ active: fontSize === 'md' }" @click="fontSize = 'md'">中</button>
            <button type="button" class="chip" :class="{ active: fontSize === 'lg' }" @click="fontSize = 'lg'">大</button>
          </div>
          <div style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap">
            <span v-if="queryKeyword" class="tag tag-gold">当前高亮：{{ queryKeyword }}</span>
            <NuxtLink :to="`/library?book=${encodeURIComponent(data.book.id)}`" class="btn btn-ghost btn-sm">检索本书</NuxtLink>
          </div>
        </div>

        <article class="chapter-paper">
          <h1 class="chapter-title">{{ data.chapter.title }}</h1>
          <p class="chapter-sub">
            《{{ data.book.title }}》 · {{ data.book.author }} · {{ formatNumber(data.chapter.chars) }} 字 · {{ data.book.license }}
          </p>
          <div class="classical-text" :class="`size-${fontSize}`">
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
    </div>
  </div>
</template>