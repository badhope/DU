/** 全站 SEO 默认值：canonical、OG 与 Twitter 卡片；各页仍可覆盖 title/description */
export default defineNuxtPlugin(() => {
  const route = useRoute()
  const config = useRuntimeConfig()
  const base = String(config.public.siteUrl || '').replace(/\/+$/, '')

  const canonicalUrl = computed(() => {
    const path = route.path === '/' ? '/' : route.path.replace(/\/+$/, '')
    return `${base}${path}`
  })
  const isArticle = computed(() => route.path.startsWith('/articles/'))

  useHead(() => ({
    link: [{ rel: 'canonical', href: canonicalUrl.value }],
    meta: [
      { property: 'og:site_name', content: 'Augur' },
      { property: 'og:locale', content: 'zh_CN' },
      { property: 'og:type', content: isArticle.value ? 'article' : 'website' },
      { property: 'og:url', content: canonicalUrl.value },
      { name: 'twitter:card', content: 'summary' },
    ],
  }))
})
