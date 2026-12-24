<script setup lang="ts">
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

const { data: res } = await useFetch<{ ok: boolean; data: { categories: string[]; items: ArticleItem[] } }>('/api/articles')
const categories = computed(() => res.value?.data.categories ?? ['全部'])
const articles = computed(() => res.value?.data.items ?? [])
const activeCategory = ref('全部')
const keyword = ref('')

const filtered = computed(() => {
  const needle = keyword.value.trim().toLowerCase()
  return articles.value.filter((item) => {
    if (activeCategory.value !== '全部' && item.category !== activeCategory.value) return false
    if (!needle) return true
    return `${item.title}${item.subtitle}${item.summary}`.toLowerCase().includes(needle)
  })
})
</script>

<template>
  <div class="container">
    <div class="page-head">
      <p class="breadcrumb"><NuxtLink to="/">首页</NuxtLink><span>/</span><span>方法论文章</span></p>
      <div class="page-head-row">
        <div>
          <h1 class="page-title">先把工具用对，再谈结果</h1>
          <p class="page-desc">
            这里不放运势营销，只讨论三件事：三套系统各自能回答什么、怎样问出可讨论的问题、如何用应验簿检验说过的话。
          </p>
        </div>
        <div class="tag tag-gold">{{ articles.length }} 篇原创</div>
      </div>
      <div style="display: flex; gap: 10px; flex-wrap: wrap; margin-top: 20px; align-items: center">
        <button
          v-for="cat in categories"
          :key="cat"
          type="button"
          class="chip"
          :class="{ active: activeCategory === cat }"
          @click="activeCategory = cat"
        >
          {{ cat }}
        </button>
        <input v-model="keyword" class="input" type="search" placeholder="搜索标题或摘要" style="max-width: 260px; min-height: 36px; border-radius: 999px; padding: 6px 14px" />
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
    </div>
  </div>
</template>