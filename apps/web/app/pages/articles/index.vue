<script setup lang="ts">
import { articleCategories, countArticlesByCategory, filterArticles } from '~/utils/articles'

useHead({
  title: '方法论文章 · 把工具用对',
  meta: [{ name: 'description', content: 'Augur 站内文章：八字、紫微、梅花的使用边界，典籍阅读方法，问事技巧与应验簿校准。' }],
})

interface ArticleItem {
  slug: string
  title: string
  subtitle: string
  category: string
  summary: string
  readMinutes: number
  updatedAt: string
}

const route = useRoute()
const router = useRouter()
const { data: res } = await useFetch<{ ok: boolean; data: { categories: string[]; items: ArticleItem[] } }>('/api/articles')
const articles = computed(() => res.value?.data.items ?? [])
const categories = computed(() => {
  const derived = articleCategories(articles.value)
  // 保留接口返回的分类顺序，同时兜底“全部”入口。
  const server = res.value?.data.categories ?? []
  const ordered = server.filter((cat) => derived.includes(cat))
  return ordered.length ? ordered : derived
})
const counts = computed(() => countArticlesByCategory(articles.value))

const routeCategory = String(route.query.category ?? '全部')
const activeCategory = ref(categories.value.includes(routeCategory) ? routeCategory : '全部')
const keyword = ref(String(route.query.q ?? ''))
const filtered = computed(() => filterArticles(articles.value, { category: activeCategory.value, keyword: keyword.value }))
const hasFilter = computed(() => activeCategory.value !== '全部' || Boolean(keyword.value.trim()))
const activeCategoryLabel = computed(() => (activeCategory.value === '全部' ? '全部分类' : activeCategory.value))

let syncingFromRoute = false

function syncRoute() {
  if (syncingFromRoute) return
  const query: Record<string, string> = {}
  if (activeCategory.value !== '全部') query.category = activeCategory.value
  if (keyword.value.trim()) query.q = keyword.value.trim()
  router.replace({ query })
}

function clearFilters() {
  activeCategory.value = '全部'
  keyword.value = ''
}

watch([activeCategory, keyword], syncRoute)

watch(
  () => route.fullPath,
  () => {
    if (route.path !== '/articles') return
    syncingFromRoute = true
    const nextCategory = String(route.query.category ?? '全部')
    activeCategory.value = categories.value.includes(nextCategory) ? nextCategory : '全部'
    keyword.value = String(route.query.q ?? '')
    nextTick(() => {
      syncingFromRoute = false
    })
  },
)
</script>

<template>
  <div class="container">
    <div class="page-head">
      <p class="breadcrumb"><NuxtLink to="/">首页</NuxtLink><span>/</span><span>方法论文章</span></p>
      <div class="page-head-row">
        <div>
          <h1 class="page-title">先把工具用对，<br class="mobile-title-break" />再谈结果</h1>
          <p class="page-desc">
            这里不放运势营销，只讨论三件事：三套系统各自能回答什么、怎样问出可讨论的问题、如何用应验簿检验说过的话。
          </p>
        </div>
        <div class="tag tag-gold">{{ articles.length }} 篇原创</div>
      </div>

      <div class="articles-category-block">
        <div class="category-bar" role="group" aria-label="文章分类">
          <button
            v-for="cat in categories"
            :key="cat"
            type="button"
            class="category-chip"
            :class="{ active: activeCategory === cat }"
            :aria-pressed="activeCategory === cat"
            @click="activeCategory = cat"
          >
            {{ cat }}
            <b>{{ counts[cat] ?? 0 }}</b>
          </button>
        </div>

        <div class="articles-toolbar">
          <div class="search-inline">
            <AugurIcon name="search" />
            <input
              v-model="keyword"
              type="search"
              placeholder="搜索标题、摘要或分类"
              aria-label="搜索文章"
              autocomplete="off"
            />
            <button v-if="keyword" type="button" class="search-inline-clear" aria-label="清空搜索" @click="keyword = ''">
              <AugurIcon name="close" />
            </button>
          </div>
          <p class="articles-result-note">
            <strong>{{ activeCategoryLabel }}</strong>
            <template v-if="keyword.trim()"> · 关键词「{{ keyword.trim() }}」</template>
            · 当前显示 {{ filtered.length }} / {{ articles.length }} 篇
            <button v-if="hasFilter" type="button" class="link-reset" style="margin-left: 8px" @click="clearFilters">清空筛选</button>
          </p>
        </div>
      </div>
    </div>

    <div v-if="filtered.length" class="article-grid" style="padding-bottom: 64px">
      <NuxtLink v-for="item in filtered" :key="item.slug" :to="`/articles/${item.slug}`" class="article-card">
        <span class="article-cat">{{ item.category }}</span>
        <h3>{{ item.title }}</h3>
        <p class="subtitle">{{ item.subtitle }}</p>
        <p>{{ item.summary }}</p>
        <div class="article-card-foot">
          <span>约 {{ item.readMinutes }} 分钟阅读</span>
          <span>阅读全文 →</span>
        </div>
      </NuxtLink>
    </div>
    <div v-else class="empty-state" style="margin-bottom: 64px">
      <strong>没有匹配的文章</strong>
      <p>试试换一个关键词或分类。</p>
      <div style="margin-top: 14px">
        <button type="button" class="btn btn-outline btn-sm" @click="clearFilters">清空筛选</button>
      </div>
    </div>
  </div>
</template>