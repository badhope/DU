<script setup lang="ts">
import {
  KNOWLEDGE_ENTRIES,
  getKnowledgeCategory,
  getKnowledgeEntry,
  knowledgeSourceLabel,
} from '@augur/shared'
import { getKnowledgeNeighbors } from '~/utils/knowledge'

interface ArticleItem {
  slug: string
  title: string
  subtitle: string
  category: string
  summary: string
  readMinutes: number
}

const route = useRoute()
const slug = computed(() => String(route.params.slug ?? ''))
const entry = computed(() => getKnowledgeEntry(slug.value))
const category = computed(() => (entry.value ? getKnowledgeCategory(entry.value.category) : null))
const entryIndex = computed(() => KNOWLEDGE_ENTRIES.findIndex((item) => item.slug === slug.value))
const neighbors = computed(() => getKnowledgeNeighbors(KNOWLEDGE_ENTRIES, slug.value))
const relatedEntries = computed(() =>
  (entry.value?.related ?? [])
    .map((item) => getKnowledgeEntry(item))
    .filter((item): item is NonNullable<typeof item> => Boolean(item)),
)

const { data: articlesRes } = await useFetch<{ ok: boolean; data: { items: ArticleItem[] } }>('/api/articles')
const relatedArticles = computed(() => {
  const wanted = new Set(entry.value?.articleSlugs ?? [])
  return (articlesRes.value?.data.items ?? []).filter((item) => wanted.has(item.slug))
})

if (!entry.value && useRequestEvent()) setResponseStatus(useRequestEvent()!, 404)

useHead({
  title: computed(() => (entry.value ? `${entry.value.title} · 知识库` : '没有找到这个词条')),
  meta: computed(() =>
    entry.value
      ? [
          { name: 'description', content: `${entry.value.title}：${entry.value.oneLine} Augur 知识库附白话解释、常见误读与可回查的古籍原文。` },
          { property: 'og:title', content: `${entry.value.title} · Augur 知识库` },
          { property: 'og:description', content: entry.value.oneLine },
          { property: 'og:type', content: 'article' },
        ]
      : [{ name: 'robots', content: 'noindex' }],
  ),
})
</script>

<template>
  <div class="container kb-detail-page">
    <div v-if="!entry || !category" class="empty-state kb-empty-page">
      <p class="eyebrow">知识库</p>
      <h1 class="page-title" style="font-size: 28px">没有找到这个词条</h1>
      <p>它可能尚未收录，或链接有误。可以先回知识库看看已整理的术语。</p>
      <div style="margin-top: 16px"><NuxtLink to="/knowledge" class="btn btn-primary">返回知识库</NuxtLink></div>
    </div>

    <template v-else>
      <section class="kb-detail-hero" :data-category="entry.category">
        <p class="breadcrumb">
          <NuxtLink to="/">首页</NuxtLink><span>/</span><NuxtLink to="/knowledge">知识库</NuxtLink><span>/</span><span>{{ entry.title }}</span>
        </p>
        <div class="kb-detail-hero-grid">
          <div class="kb-detail-hero-copy">
            <div class="kb-detail-kicker">
              <span class="kb-card-seal">{{ category.glyph }}</span>
              <span>{{ category.label }}</span>
              <i />
              <span>第 {{ String(entryIndex + 1).padStart(2, '0') }} / {{ KNOWLEDGE_ENTRIES.length }} 条</span>
            </div>
            <h1 class="kb-title">{{ entry.title }}</h1>
            <p class="kb-detail-subtitle">{{ entry.subtitle }}</p>
            <p class="kb-detail-oneline">{{ entry.oneLine }}</p>
            <div class="kb-detail-meta">
              <span><AugurIcon name="book" /> {{ entry.quotes.length }} 处古籍原文</span>
              <span><AugurIcon name="search" /> {{ entry.searchTerms.length }} 个延伸检索</span>
              <span v-if="relatedEntries.length"><AugurIcon name="layers" /> {{ relatedEntries.length }} 个相关词条</span>
            </div>
          </div>
          <div class="kb-detail-seal" aria-hidden="true">
            <span class="kb-detail-seal-glyph">{{ category.glyph }}</span>
            <span class="kb-detail-seal-text">Augur · 知识库</span>
          </div>
        </div>
      </section>

      <div class="kb-detail-grid" :data-category="entry.category">
        <main class="kb-detail-main">
          <section class="kb-block kb-block-oneline">
            <p class="eyebrow">一句话理解</p>
            <p class="kb-oneline-text">{{ entry.oneLine }}</p>
          </section>

          <section class="kb-block">
            <div class="kb-block-head">
              <span class="kb-block-no">壹</span>
              <h2>白话解读</h2>
            </div>
            <p class="kb-summary">{{ entry.summary }}</p>
          </section>

          <section class="kb-block">
            <div class="kb-block-head">
              <span class="kb-block-no">贰</span>
              <h2>抓住三点</h2>
            </div>
            <ol class="kb-points">
              <li v-for="(point, index) in entry.keyPoints" :key="index">
                <span class="kb-point-no">{{ index + 1 }}</span>
                <p>{{ point }}</p>
              </li>
            </ol>
          </section>

          <section class="kb-block kb-quote-block">
            <div class="kb-block-head">
              <span class="kb-block-no">叁</span>
              <h2>古籍原文</h2>
            </div>
            <p class="kb-block-desc">以下原文均已在站内语料中逐字核对，点“回查原文”可定位到对应章节并高亮关键词。</p>
            <div class="kb-quotes">
              <article v-for="(quote, index) in entry.quotes" :key="index" class="kb-quote-card">
                <span class="kb-quote-mark" aria-hidden="true">“</span>
                <blockquote>{{ quote.text }}</blockquote>
                <div class="kb-quote-foot">
                  <div>
                    <span class="kb-quote-source">{{ knowledgeSourceLabel(quote) }}</span>
                    <span class="kb-quote-tag">已核原文</span>
                  </div>
                  <NuxtLink
                    :to="`/library/${quote.bookId}/${quote.chapterId}?q=${encodeURIComponent(quote.highlight)}`"
                    class="btn btn-outline btn-sm"
                  >回查原文 →</NuxtLink>
                </div>
              </article>
            </div>
          </section>

          <section class="kb-block kb-misread">
            <div class="kb-block-head">
              <span class="kb-block-no">肆</span>
              <h2>别急着下结论</h2>
            </div>
            <p>{{ entry.misread }}</p>
          </section>

          <nav class="kb-neighbors" aria-label="相邻词条">
            <NuxtLink v-if="neighbors.prev" :to="`/knowledge/${neighbors.prev.slug}`" class="kb-neighbor">
              <span>← 上一条</span>
              <strong>{{ neighbors.prev.title }}</strong>
            </NuxtLink>
            <span v-else />
            <NuxtLink to="/knowledge" class="kb-neighbor kb-neighbor-center">
              <span>全部词条</span>
              <strong>知识库</strong>
            </NuxtLink>
            <NuxtLink v-if="neighbors.next" :to="`/knowledge/${neighbors.next.slug}`" class="kb-neighbor kb-neighbor-next">
              <span>下一条 →</span>
              <strong>{{ neighbors.next.title }}</strong>
            </NuxtLink>
            <span v-else />
          </nav>
        </main>

        <aside class="kb-detail-side">
          <div class="kb-side-card">
            <p class="eyebrow">继续追问</p>
            <h3>去典籍里搜原文</h3>
            <div class="kb-term-cloud">
              <NuxtLink
                v-for="term in entry.searchTerms"
                :key="term"
                :to="{ path: '/library', query: { q: term } }"
                class="kb-term"
              >{{ term }}</NuxtLink>
            </div>
          </div>

          <div v-if="relatedEntries.length" class="kb-side-card">
            <p class="eyebrow">相关词条</p>
            <h3>顺着这条线读下去</h3>
            <div class="kb-related-list">
              <NuxtLink
                v-for="item in relatedEntries"
                :key="item.slug"
                :to="`/knowledge/${item.slug}`"
                class="kb-related-item"
              >
                <span class="kb-related-glyph" :data-category="item.category">{{ getKnowledgeCategory(item.category).glyph }}</span>
                <div>
                  <strong>{{ item.title }}</strong>
                  <span>{{ item.subtitle }}</span>
                </div>
                <AugurIcon name="arrow" />
              </NuxtLink>
            </div>
          </div>

          <div v-if="relatedArticles.length" class="kb-side-card">
            <p class="eyebrow">延伸阅读</p>
            <h3>把方法放回使用场景</h3>
            <div class="kb-article-list">
              <NuxtLink v-for="article in relatedArticles" :key="article.slug" :to="`/articles/${article.slug}`" class="kb-article-link">
                <strong>{{ article.title }}</strong>
                <span>{{ article.category }} · {{ article.readMinutes }} 分钟</span>
              </NuxtLink>
            </div>
          </div>

          <div class="kb-side-cta">
            <p>读完术语，把问题写下来试试。</p>
            <div class="kb-side-cta-actions">
              <NuxtLink to="/divine" class="btn btn-primary btn-sm">去问事</NuxtLink>
              <NuxtLink to="/library" class="btn btn-outline btn-sm">翻典籍</NuxtLink>
            </div>
          </div>
          <p class="kb-side-note">词条只作传统文化普及与术语说明，不构成医疗、法律、投资建议，也不替任何人下命运断言。</p>
        </aside>
      </div>
    </template>
  </div>
</template>