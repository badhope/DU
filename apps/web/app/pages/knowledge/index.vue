<script setup lang="ts">
import {
  KNOWLEDGE_CATEGORIES,
  KNOWLEDGE_ENTRIES,
  getKnowledgeCategory,
  getKnowledgeEntry,
  type KnowledgeCategoryId,
  type KnowledgeEntry,
} from '@augur/shared'
import { countKnowledgeByCategory, filterKnowledgeEntries, type KnowledgeFilterCategory } from '~/utils/knowledge'

useHead({
  title: '知识库 · 术语、白话与古籍原文',
  meta: [
    {
      name: 'description',
      content:
        'Augur 知识库：用白话讲清五行生克、十神、月令、用神、四化、体用、动爻、治未病等术语，每条都附可回查的古籍原文与延伸阅读。',
    },
    { property: 'og:title', content: '知识库 · 术语、白话与古籍原文' },
    { property: 'og:description', content: '从一个词读懂一张盘：白话解释、要点、常见误读与可核对的古籍原文。' },
  ],
})

const route = useRoute()
const router = useRouter()
const validCategories = new Set<string>(KNOWLEDGE_CATEGORIES.map((item) => item.id))

function initialCategory(): KnowledgeFilterCategory {
  const value = String(route.query.category ?? '')
  return validCategories.has(value) ? (value as KnowledgeCategoryId) : 'all'
}

const q = ref(String(route.query.q ?? ''))
const activeCategory = ref<KnowledgeFilterCategory>(initialCategory())
const counts = computed(() => countKnowledgeByCategory(KNOWLEDGE_ENTRIES))
const filtered = computed(() =>
  filterKnowledgeEntries(KNOWLEDGE_ENTRIES, { category: activeCategory.value, query: q.value }),
)
const totalQuotes = computed(() => KNOWLEDGE_ENTRIES.reduce((sum, entry) => sum + entry.quotes.length, 0))

const starters = computed(() =>
  ['wuxing-shengke', 'yueling', 'meihua-tiyong']
    .map((slug) => getKnowledgeEntry(slug))
    .filter((entry): entry is KnowledgeEntry => Boolean(entry)),
)

const popularTerms = computed(() => {
  const seen = new Set<string>()
  const list: Array<{ term: string; slug: string }> = []
  for (const entry of KNOWLEDGE_ENTRIES) {
    for (const term of entry.searchTerms) {
      if (seen.has(term)) continue
      seen.add(term)
      list.push({ term, slug: entry.slug })
      if (list.length >= 8) return list
    }
  }
  return list
})

const compassNodes = computed(() =>
  KNOWLEDGE_CATEGORIES.map((category, index) => {
    const angle = (-90 + index * (360 / KNOWLEDGE_CATEGORIES.length)) * (Math.PI / 180)
    return {
      ...category,
      style: {
        left: `${50 + 40 * Math.cos(angle)}%`,
        top: `${50 + 40 * Math.sin(angle)}%`,
      },
    }
  }),
)

const hasFilter = computed(() => Boolean(q.value.trim()) || activeCategory.value !== 'all')
const activeCategoryLabel = computed(() =>
  activeCategory.value === 'all' ? '全部分类' : getKnowledgeCategory(activeCategory.value).label,
)

function syncRoute() {
  const query: Record<string, string> = {}
  const keyword = q.value.trim()
  if (keyword) query.q = keyword
  if (activeCategory.value !== 'all') query.category = activeCategory.value
  router.replace({ query })
}

function chooseCategory(id: KnowledgeFilterCategory) {
  activeCategory.value = id
  syncRoute()
}

function clearFilters() {
  q.value = ''
  activeCategory.value = 'all'
  syncRoute()
}

watch([q, activeCategory], syncRoute)
</script>

<template>
  <div class="container kb-page">
    <section class="kb-hero">
      <div class="kb-hero-copy">
        <p class="breadcrumb"><NuxtLink to="/">首页</NuxtLink><span>/</span><span>知识库</span></p>
        <p class="eyebrow">知识库 · 术语地图</p>
        <h1 class="kb-title">从一个词，<em>读懂一张盘。</em></h1>
        <p class="page-desc kb-lead">
          不背玄乎口诀。每个术语先讲白话、再标常见误读，最后回到古籍原文里坐实出处。读完可以继续问事、排盘，也可以直接翻书。
        </p>
        <div class="kb-hero-stats" aria-label="知识库概览">
          <span><strong>{{ KNOWLEDGE_ENTRIES.length }}</strong> 个词条</span>
          <i />
          <span><strong>{{ KNOWLEDGE_CATEGORIES.length }}</strong> 门学问</span>
          <i />
          <span><strong>{{ totalQuotes }}</strong> 处可核原文</span>
        </div>
      </div>

      <div class="kb-hero-visual" aria-hidden="true">
        <span class="kb-halo halo-a" />
        <span class="kb-halo halo-b" />
        <div class="kb-compass">
          <span class="kb-compass-ring" />
          <span class="kb-compass-core">知<small>识</small></span>
          <span
            v-for="node in compassNodes"
            :key="node.id"
            class="kb-compass-node"
            :data-category="node.id"
            :style="node.style"
          >{{ node.glyph }}</span>
        </div>
        <p class="kb-compass-caption">词条 · 原文 · 回查</p>
      </div>
    </section>

    <section class="kb-finder" aria-label="搜索与分类">
      <div class="kb-search-row">
        <label class="kb-search">
          <AugurIcon name="search" />
          <input
            v-model="q"
            class="input kb-search-input"
            type="search"
            placeholder="搜词条：例如 用神、体用、四化、月令"
            aria-label="搜索知识库词条"
          />
          <button v-if="q" type="button" class="kb-search-clear" @click="q = ''">清空</button>
        </label>
      </div>
      <div class="kb-category-row" role="group" aria-label="知识分类">
        <button
          type="button"
          class="kb-category-chip"
          :class="{ active: activeCategory === 'all' }"
          @click="chooseCategory('all')"
        >
          <span>全部</span>
          <b>{{ counts.all }}</b>
        </button>
        <button
          v-for="category in KNOWLEDGE_CATEGORIES"
          :key="category.id"
          type="button"
          class="kb-category-chip"
          :class="{ active: activeCategory === category.id }"
          :data-category="category.id"
          @click="chooseCategory(category.id)"
        >
          <span>{{ category.label }}</span>
          <b>{{ counts[category.id] ?? 0 }}</b>
        </button>
      </div>
      <div class="kb-result-bar">
        <p>
          <strong>{{ activeCategoryLabel }}</strong>
          <template v-if="q.trim()"> · 关键词「{{ q.trim() }}」</template>
          <span> 共 {{ filtered.length }} 条</span>
        </p>
        <button v-if="hasFilter" type="button" class="kb-reset" @click="clearFilters">重置筛选</button>
      </div>
    </section>

    <section v-if="!hasFilter" class="kb-path-section">
      <div class="kb-section-head">
        <div>
          <p class="eyebrow">不知从哪读起</p>
          <h2>三步，把命理的地基搭起来</h2>
        </div>
        <span class="kb-section-note">大约 8 分钟</span>
      </div>
      <div class="kb-path-grid">
        <NuxtLink
          v-for="(entry, index) in starters"
          :key="entry.slug"
          :to="`/knowledge/${entry.slug}`"
          class="kb-path-card"
          :data-category="entry.category"
        >
          <span class="kb-path-no">0{{ index + 1 }}</span>
          <span class="kb-path-glyph">{{ getKnowledgeCategory(entry.category).glyph }}</span>
          <h3>{{ entry.title }}</h3>
          <p>{{ entry.oneLine }}</p>
          <span class="kb-path-link">读这个词条 <AugurIcon name="arrow" /></span>
        </NuxtLink>
      </div>
    </section>

    <section class="kb-list-section">
      <div class="kb-section-head">
        <div>
          <p class="eyebrow">{{ hasFilter ? '筛选结果' : '全部词条' }}</p>
          <h2>{{ hasFilter ? `「${activeCategoryLabel}」下的词条` : '按主题，慢慢读' }}</h2>
        </div>
        <span class="kb-section-note">每一条都附原文出处</span>
      </div>

      <div v-if="filtered.length" class="kb-card-grid">
        <NuxtLink
          v-for="entry in filtered"
          :key="entry.slug"
          :to="`/knowledge/${entry.slug}`"
          class="kb-card"
          :data-category="entry.category"
        >
          <div class="kb-card-top">
            <span class="kb-card-seal">{{ getKnowledgeCategory(entry.category).glyph }}</span>
            <span class="kb-card-cat">{{ getKnowledgeCategory(entry.category).label }}</span>
            <span class="kb-card-index">{{ String(KNOWLEDGE_ENTRIES.indexOf(entry) + 1).padStart(2, '0') }}</span>
          </div>
          <div class="kb-card-body">
            <h3>{{ entry.title }}</h3>
            <p class="kb-card-sub">{{ entry.subtitle }}</p>
            <p class="kb-card-line">{{ entry.oneLine }}</p>
          </div>
          <div class="kb-card-foot">
            <span>{{ entry.quotes.length }} 处原文</span>
            <span>{{ entry.searchTerms.length }} 个延伸检索</span>
            <span class="kb-card-go">进入词条 <AugurIcon name="arrow" /></span>
          </div>
        </NuxtLink>
      </div>

      <div v-else class="empty-state kb-empty">
        <strong>没有找到相关词条</strong>
        <p>试试更短的关键词，或者换一个分类；也可以直接去典籍阅览室搜原文。</p>
        <div class="kb-empty-actions">
          <button type="button" class="btn btn-outline btn-sm" @click="clearFilters">清空筛选</button>
          <NuxtLink :to="{ path: '/library', query: q.trim() ? { q: q.trim() } : {} }" class="btn btn-primary btn-sm">
            去典籍里搜搜看
          </NuxtLink>
        </div>
      </div>
    </section>

    <section class="kb-library-cta">
      <div class="kb-library-copy">
        <p class="eyebrow">读完了，去原文里坐一会儿</p>
        <h2>{{ KNOWLEDGE_ENTRIES.length }} 个词条只是路标，真正厚的是典籍原文</h2>
        <p>十二部公版古籍已接入站内阅览室，支持简体输入、繁简归一与去标点检索。点任意检索词，直接跳到原文命中的章节。</p>
        <div class="kb-term-cloud" aria-label="热门检索词">
          <NuxtLink
            v-for="item in popularTerms"
            :key="item.term"
            :to="{ path: '/library', query: { q: item.term } }"
            class="kb-term"
          >{{ item.term }}</NuxtLink>
        </div>
      </div>
      <div class="kb-library-actions">
        <NuxtLink to="/library" class="btn btn-primary btn-lg">进典籍阅览室 <AugurIcon name="arrow" /></NuxtLink>
        <NuxtLink to="/articles" class="btn btn-outline">看方法论文章</NuxtLink>
      </div>
    </section>
  </div>
</template>