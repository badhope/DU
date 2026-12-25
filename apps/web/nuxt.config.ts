export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  app: {
    head: {
      htmlAttrs: { lang: 'zh-CN' },
      titleTemplate: '%s · Augur',
      title: 'Augur · 传统文化研究与自省平台',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'theme-color', content: '#f6f0e3' },
        {
          name: 'description',
          content: 'Augur 是一个以确定性排盘为事实底座的传统文化研究与自省平台：两师独立会诊、古籍原文可核、应验簿长期校准。',
        },
        { name: 'format-detection', content: 'telephone=no' },
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'stylesheet', href: '/main.css' },
        { rel: 'stylesheet', href: '/day.css' },
        { rel: 'stylesheet', href: '/nav.css' },
        { rel: 'stylesheet', href: '/theme-dark.css', id: 'theme-dark', media: 'not all' },
      ],
      script: [
        {
          key: 'augur-theme-init',
          innerHTML:
            "(function(){var d=document.documentElement;var t='light';try{t=localStorage.getItem('augur-theme')==='dark'?'dark':'light'}catch(e){}d.dataset.theme=t;var l=document.getElementById('theme-dark');if(l&&t==='dark'){l.media='all';}})();",
        },
      ],
    },
  },
  runtimeConfig: {
    public: {
      siteName: 'Augur',
      siteTagline: '先算事实，再谈选择',
      siteUrl: process.env.NUXT_PUBLIC_SITE_URL || 'https://augur.badhope.top',
    },
  },
  devServer: {
    host: '127.0.0.1',
    port: 3000,
  },
  vite: {
    optimizeDeps: {
      exclude: ['@augur/core', '@augur/shared', '@augur/db'],
    },
  },
  nitro: {
    experimental: {
      // 让 Nitro 只打包服务端实际用到的核心模块；better-sqlite3 作为原生模块外置
      asyncContext: true,
    },
    externals: {
      external: ['better-sqlite3'],
    },
  },
  typescript: {
    strict: true,
    typeCheck: false,
  },
})