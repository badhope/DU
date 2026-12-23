<script setup lang="ts">
interface ArticleDetail {
  slug: string
  title: string
  subtitle: string
  category: string
  summary: string
  content: string
  readMinutes: number
  updatedAt: string
}
interface RelatedItem {
  slug: string
  title: string
  subtitle: string
  category: string
  summary: string
}

const route = useRoute()
const slug = String(route.params.slug ?? '')
const { data: res, error } = await useFetch<{ ok: boolean; data: { article: ArticleDetail; related: RelatedItem[] } }>(`/api/articles/${slug}`)
const article = computed(() => res.value?.data.article ?? null)
const related = computed(() => res.value?.data.related ?? [])

useHead({
  title: computed(() => article.value?.title ?? '文章'),
  meta: computed(() =>
    article.value
      ? [
          { name: 'description', content: article.value.summary },
          { property: 'og:title', content: article.value.title },
          { property: 'og:description', content: article.value.summary },
          { property: 'article:section', content: article.value.category },
        ]
      : [],
  ),
})

const copied = ref(false)
async function copyLink() {
  try {
    await navigator.clipboard.writeText(window.location.href)
    copied.value = true
    setTimeout(() => (copied.value = false), 1800)
  } catch {
    copied.value = false
  }
}
</script>

<template>
  <div class="container container-narrow">
    <div v-if="error || !article" class="empty-state" style="margin-top: 60px">
      <strong>没有找到这篇文章</strong>
      <p>链接可能已失效。</p>
      <div style="margin-top: 16px"><NuxtLink to="/articles" class="btn btn-primary">返回文章列表</NuxtLink></div>
    </div>

    <template v-else>
      <header class="article-hero">
        <p class="breadcrumb">
          <NuxtLink to="/">首页</NuxtLink><span>/</span><NuxtLink to="/articles">方法论文章</NuxtLink><span>/</span><span>{{ article.category }}</span>
        </p>
        <span class="tag tag-red">{{ article.category }}</span>
        <h1>{{ article.title }}</h1>
        <p class="subtitle">{{ article.subtitle }}</p>
        <div class="article-meta">
          <span>约 {{ article.readMinutes }} 分钟阅读</span>
          <span>更新于 {{ formatDate(article.updatedAt) }}</span>
          <button type="button" class="btn btn-ghost btn-sm no-print" @click="copyLink">{{ copied ? '链接已复制' : '复制链接' }}</button>
        </div>
      </header>

      <article style="padding-bottom: 44px">
        <ArticleBody :content="article.content" />
      </article>

      <div class="card card-pad" style="margin-bottom: 40px; display: flex; align-items: center; justify-content: space-between; gap: 18px; flex-wrap: wrap">
        <div>
          <h3 style="font-family: var(--font-serif); font-size: 20px; letter-spacing: 0.04em">读完以后，拿一个具体问题试一试</h3>
          <p class="form-hint" style="margin-top: 4px">写清时间范围与现实约束，带着检验的心态看一份报告。</p>
        </div>
        <div style="display: flex; gap: 8px">
          <NuxtLink to="/divine" class="btn btn-primary">开始问事 →</NuxtLink>
          <NuxtLink to="/chart" class="btn btn-outline">打开排盘</NuxtLink>
        </div>
      </div>

      <section v-if="related.length" style="padding-bottom: 64px">
        <div class="section-head" style="margin-bottom: 16px">
          <div>
            <p class="eyebrow">继续阅读</p>
            <h2 class="section-title" style="font-size: 23px">相关文章</h2>
          </div>
        </div>
        <div class="article-list">
          <NuxtLink v-for="item in related" :key="item.slug" :to="`/articles/${item.slug}`" class="article-item">
            <span class="article-cat">{{ item.category }}</span>
            <h4>{{ item.title }}</h4>
          </NuxtLink>
        </div>
      </section>
    </template>
  </div>
</template>