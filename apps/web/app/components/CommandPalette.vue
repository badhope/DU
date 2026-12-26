<script setup lang="ts">
import { KNOWLEDGE_ENTRIES, getKnowledgeCategory } from '@augur/shared'
import type { ComponentPublicInstance } from 'vue'
import { isAdminUser } from '~/composables/useCurrentUser'
import { FLAT_NAV, NAV_GROUPS, UTILITY_NAV } from '~/utils/navigation'

interface BookLite {
  id: string
  title: string
  author: string
  dynasty: string
  chapters: number
  firstChapter: string | null
}

interface ArticleLite {
  slug: string
  title: string
  subtitle: string
  category: string
  readMinutes: number
}

interface SearchEntry {
  key: string
  group: string
  label: string
  sub: string
  to: string
  glyph: string
  keywords: string[]
  rank: number
}

interface IndexedEntry extends SearchEntry {
  index: number
}

interface PaletteSection {
  id: string
  title: string
  items: SearchEntry[]
  showGroup?: boolean
}

const route = useRoute()
const { user } = useCurrentUser()
const { open, openPalette, closePalette } = useCommandPalette()

const query = ref('')
const activeIndex = ref(0)
const inputRef = ref<HTMLInputElement | null>(null)
const panelRef = ref<HTMLElement | null>(null)
const books = ref<BookLite[]>([])
const articles = ref<ArticleLite[]>([])
const itemRefs = new Map<number, HTMLElement>()
let indexLoaded = false
let previousOverflow = ''
let lastFocused: HTMLElement | null = null

const QUICK_QUERIES = ['用神', '体用', '四化', '三命通会', '问事技巧']

const pageGroupRank: Record<string, number> = { ask: 0, chart: 1, canon: 2, journal: 3 }

const pageEntries: SearchEntry[] = FLAT_NAV.map((item) => ({
  key: `page-${item.id}`,
  group: NAV_GROUPS.find((group) => group.id === item.group)?.label ?? '页面',
  label: item.label,
  sub: item.desc,
  to: item.to,
  glyph: item.glyph,
  keywords: [item.label, item.desc, ...item.keywords],
  rank: pageGroupRank[item.group] ?? 4,
}))

const utilityEntries = computed<SearchEntry[]>(() => [
  ...UTILITY_NAV.map((item) => ({
    key: `utility-${item.id}`,
    group: '我的',
    label: item.label,
    sub: item.desc,
    to: item.to,
    glyph: item.glyph,
    keywords: [item.label, item.desc, ...item.keywords],
    rank: 6,
  })),
  ...(isAdminUser(user.value)
    ? [
        {
          key: 'utility-admin',
          group: '我的',
          label: '运营后台',
          sub: '用户、角色与运行观测',
          to: '/admin',
          glyph: '管',
          keywords: ['后台', '管理', '运营', 'admin'],
          rank: 6,
        },
      ]
    : []),
])

const knowledgeEntries: SearchEntry[] = KNOWLEDGE_ENTRIES.map((entry) => {
  const category = getKnowledgeCategory(entry.category)
  return {
    key: `knowledge-${entry.slug}`,
    group: '知识词条',
    label: entry.title,
    sub: `${category.label} · ${entry.subtitle}`,
    to: `/knowledge/${entry.slug}`,
    glyph: category.glyph,
    keywords: [entry.title, entry.subtitle, entry.oneLine, category.label, ...entry.aliases, ...entry.searchTerms],
    rank: 5,
  }
})

const bookEntries = computed<SearchEntry[]>(() =>
  books.value.map((book) => ({
    key: `book-${book.id}`,
    group: '典籍',
    label: `《${book.title}》`,
    sub: `${book.dynasty || '传统典籍'} · ${book.author || '佚名'} · ${book.chapters} 章`,
    to: book.firstChapter ? `/library/${book.id}/${book.firstChapter}` : `/library/${book.id}`,
    glyph: '典',
    keywords: [book.title, book.author, book.dynasty, '古籍', '典籍'],
    rank: 2,
  })),
)

const articleEntries = computed<SearchEntry[]>(() =>
  articles.value.map((article) => ({
    key: `article-${article.slug}`,
    group: '文章',
    label: article.title,
    sub: `${article.category} · 约 ${article.readMinutes} 分钟`,
    to: `/articles/${article.slug}`,
    glyph: '文',
    keywords: [article.title, article.subtitle, article.category, '文章', '方法论'],
    rank: 3,
  })),
)

const allEntries = computed<SearchEntry[]>(() => [
  ...pageEntries,
  ...knowledgeEntries,
  ...bookEntries.value,
  ...articleEntries.value,
  ...utilityEntries.value,
])

function normalize(value: string) {
  return value.toLowerCase().replace(/\s+/g, '')
}

const directorySections = computed<PaletteSection[]>(() => [
  ...NAV_GROUPS.map((group) => ({
    id: group.id,
    title: `${group.label} · ${group.tagline}`,
    items: pageEntries.filter((entry) => entry.group === group.label),
  })),
  {
    id: 'utility',
    title: '我的 · 档案与站点说明',
    items: utilityEntries.value,
  },
])

const sections = computed<PaletteSection[]>(() => {
  const needle = normalize(query.value.trim())
  if (!needle) return directorySections.value

  const ranked = allEntries.value
    .map((entry) => {
      const label = normalize(entry.label)
      const haystack = normalize(`${entry.label}${entry.sub}${entry.keywords.join('')}`)
      if (!haystack.includes(needle)) return null
      let score = 20
      if (label === needle) score = 130
      else if (label.startsWith(needle)) score = 100
      else if (label.includes(needle)) score = 70
      return { entry, score }
    })
    .filter((item): item is { entry: SearchEntry; score: number } => Boolean(item))
    .sort((a, b) => b.score - a.score || a.entry.rank - b.entry.rank || a.entry.label.localeCompare(b.entry.label, 'zh-CN'))
    .slice(0, 16)
    .map((item) => item.entry)

  if (!ranked.length) return []
  return [{ id: 'results', title: `找到 ${ranked.length} 个结果`, items: ranked, showGroup: true }]
})

const indexedSections = computed(() => {
  let counter = 0
  return sections.value.map((section) => ({
    ...section,
    items: section.items.map<IndexedEntry>((item) => ({ ...item, index: counter++ })),
  }))
})

const flatVisible = computed<IndexedEntry[]>(() => indexedSections.value.flatMap((section) => section.items))

function markParts(text: string) {
  const needle = query.value.trim()
  if (!needle) return [{ text, hit: false }]
  const lower = text.toLowerCase()
  const index = lower.indexOf(needle.toLowerCase())
  if (index < 0) return [{ text, hit: false }]
  return [
    { text: text.slice(0, index), hit: false },
    { text: text.slice(index, index + needle.length), hit: true },
    { text: text.slice(index + needle.length), hit: false },
  ].filter((part) => part.text)
}

function setItemRef(el: Element | ComponentPublicInstance | null, index: number) {
  if (el instanceof HTMLElement) itemRefs.set(index, el)
  else itemRefs.delete(index)
}

function setActive(index: number) {
  activeIndex.value = index
}

async function ensureIndex() {
  if (indexLoaded) return
  indexLoaded = true
  try {
    const [booksRes, articlesRes] = await Promise.all([
      $fetch<{ ok: boolean; data: { books: BookLite[] } }>('/api/library/books'),
      $fetch<{ ok: boolean; data: { items: ArticleLite[] } }>('/api/articles'),
    ])
    books.value = booksRes.data.books ?? []
    articles.value = articlesRes.data.items ?? []
  } catch {
    indexLoaded = false
  }
}

async function go(to: string) {
  closePalette()
  await navigateTo(to)
}

function move(delta: number) {
  const total = flatVisible.value.length
  if (!total) return
  activeIndex.value = (activeIndex.value + delta + total) % total
}

function onInputKeydown(event: KeyboardEvent) {
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    move(1)
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    move(-1)
  } else if (event.key === 'Enter') {
    event.preventDefault()
    const target = flatVisible.value[activeIndex.value]
    if (target) go(target.to)
  } else if (event.key === 'Escape') {
    event.preventDefault()
    closePalette()
  }
}

function useQuickQuery(term: string) {
  query.value = term
  activeIndex.value = 0
  inputRef.value?.focus()
}

function trapFocus(event: KeyboardEvent) {
  const root = panelRef.value
  if (!root) return
  const focusables = Array.from(
    root.querySelectorAll<HTMLElement>('input:not([disabled]), button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'),
  ).filter((el) => el.offsetParent !== null)
  if (!focusables.length) return
  const first = focusables[0]!
  const last = focusables[focusables.length - 1]!
  const active = document.activeElement as HTMLElement | null
  if (event.shiftKey) {
    if (!active || active === first || !root.contains(active)) {
      event.preventDefault()
      last.focus()
    }
  } else if (!active || active === last || !root.contains(active)) {
    event.preventDefault()
    first.focus()
  }
}

function onGlobalKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && open.value) {
    event.preventDefault()
    closePalette()
    return
  }
  if (event.key === 'Tab' && open.value) {
    trapFocus(event)
    return
  }
  const target = event.target as HTMLElement | null
  const typing =
    Boolean(target) &&
    (target!.tagName === 'INPUT' ||
      target!.tagName === 'TEXTAREA' ||
      target!.tagName === 'SELECT' ||
      target!.isContentEditable)

  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    if (open.value) closePalette()
    else openPalette()
    return
  }
  if (event.key === '/' && !typing && !open.value) {
    event.preventDefault()
    openPalette()
  }
}

watch(query, () => {
  activeIndex.value = 0
})

watch(flatVisible, (items) => {
  if (activeIndex.value >= items.length) activeIndex.value = 0
})

watch(activeIndex, async (index) => {
  await nextTick()
  itemRefs.get(index)?.scrollIntoView({ block: 'nearest' })
})

watch(open, async (isOpen) => {
  if (typeof document === 'undefined') return
  if (isOpen) {
    lastFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null
    previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    query.value = ''
    activeIndex.value = 0
    ensureIndex()
    await nextTick()
    inputRef.value?.focus()
    inputRef.value?.select()
  } else {
    document.body.style.overflow = previousOverflow
    if (lastFocused && lastFocused.isConnected) lastFocused.focus({ preventScroll: true })
    lastFocused = null
  }
})

watch(
  () => route.fullPath,
  () => {
    if (open.value) closePalette()
  },
)

onMounted(() => document.addEventListener('keydown', onGlobalKeydown))
onBeforeUnmount(() => {
  document.removeEventListener('keydown', onGlobalKeydown)
  if (typeof document !== 'undefined') document.body.style.overflow = previousOverflow
})
</script>

<template>
  <Teleport to="body">
    <Transition name="palette-fade">
      <div v-if="open" class="palette-layer" @pointerdown.self="closePalette">
        <section
          ref="panelRef"
          class="palette-panel"
          role="dialog"
          aria-modal="true"
          aria-label="全站快速查找"
          @pointerdown.stop
        >
          <header class="palette-search-row">
            <AugurIcon name="search" class="palette-search-icon" />
            <input
              ref="inputRef"
              v-model="query"
              class="palette-input"
              type="search"
              placeholder="搜页面、知识词条、典籍或文章…"
              aria-label="搜索页面、知识词条、典籍或文章"
              autocomplete="off"
              spellcheck="false"
              @keydown="onInputKeydown"
            />
            <button v-if="query" type="button" class="palette-clear" aria-label="清空搜索" @click="query = ''">
              <AugurIcon name="close" />
            </button>
            <button type="button" class="palette-close" aria-label="关闭快速查找" @click="closePalette">
              <span class="palette-close-text">Esc</span>
              <AugurIcon name="close" class="palette-close-icon" />
            </button>
          </header>

          <div v-if="!query.trim()" class="palette-quick-row">
            <span>试试</span>
            <button v-for="term in QUICK_QUERIES" :key="term" type="button" @click="useQuickQuery(term)">
              {{ term }}
            </button>
          </div>

          <div class="palette-body">
            <template v-if="indexedSections.length">
              <section v-for="section in indexedSections" :key="section.id" class="palette-section">
                <h2 class="palette-section-title">{{ section.title }}</h2>
                <div class="palette-list">
                  <button
                    v-for="item in section.items"
                    :key="item.key"
                    :ref="(el) => setItemRef(el, item.index)"
                    type="button"
                    class="palette-item"
                    :class="{ active: activeIndex === item.index }"
                    @pointermove="setActive(item.index)"
                    @click="go(item.to)"
                  >
                    <span class="palette-item-glyph">{{ item.glyph }}</span>
                    <span class="palette-item-copy">
                      <span class="palette-item-title">
                        <strong>
                          <template v-for="(part, i) in markParts(item.label)" :key="i">
                            <mark v-if="part.hit">{{ part.text }}</mark>
                            <template v-else>{{ part.text }}</template>
                          </template>
                        </strong>
                        <span v-if="section.showGroup" class="palette-group-pill">{{ item.group }}</span>
                      </span>
                      <span class="palette-item-sub">{{ item.sub }}</span>
                    </span>
                    <AugurIcon name="arrow" class="palette-item-arrow" />
                  </button>
                </div>
              </section>
            </template>

            <div v-else class="palette-empty">
              <span class="palette-empty-glyph">寻</span>
              <strong>没有找到「{{ query.trim() }}」</strong>
              <p>换个更短的词试试，也可以直接搜“用神”“体用”“三命通会”，或者去问事页把问题写下来。</p>
              <div class="palette-empty-actions">
                <button type="button" class="btn btn-outline btn-sm" @click="query = ''">回到目录</button>
                <button type="button" class="btn btn-primary btn-sm" @click="go('/divine')">去问事</button>
              </div>
            </div>
          </div>

          <footer class="palette-foot">
            <span class="palette-foot-hints">
              <span><kbd>↑</kbd><kbd>↓</kbd> 选择</span>
              <span><kbd>↵</kbd> 打开</span>
              <span><kbd>Esc</kbd> 关闭</span>
            </span>
            <span class="palette-foot-note">页面 · 词条 · 典籍 · 文章</span>
            <span class="palette-foot-touch">点按一项打开 · 右上角关闭</span>
          </footer>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>