<script setup lang="ts">
const { user } = useCurrentUser()
const { refresh } = useCurrentUser()
const { theme, toggle } = useTheme()
const themeLabel = computed(() => (theme.value === 'dark' ? '切换到浅色模式' : '切换到暗色模式'))
onMounted(() => {
  if (!user.value) refresh().catch(() => {})
})
const nav = [
  { to: '/divine', label: '问事' },
  { to: '/chart', label: '排盘' },
  { to: '/library', label: '典籍' },
  { to: '/masters', label: '三师' },
  { to: '/articles', label: '文章' },
  { to: '/ledger', label: '应验簿' },
]
</script>

<template>
  <header class="site-header">
    <div class="container">
      <NuxtLink to="/" class="brand" aria-label="天机台首页">
        <span class="brand-seal">天</span>
        <span class="brand-text">
          <span class="brand-name">天机台</span>
          <span class="brand-sub">TIANJI TOWER</span>
        </span>
      </NuxtLink>

      <nav class="main-nav" aria-label="主导航">
        <NuxtLink v-for="item in nav" :key="item.to" :to="item.to" class="nav-link">
          {{ item.label }}
        </NuxtLink>
        <NuxtLink v-if="isAdminUser(user)" to="/admin" class="nav-link">后台</NuxtLink>
      </nav>

      <div class="header-actions">
        <button
          type="button"
          class="theme-toggle"
          :aria-label="themeLabel"
          :title="themeLabel"
          @click="toggle"
        >
          <TianjiIcon :name="theme === 'dark' ? 'sun' : 'moon'" />
        </button>
        <NuxtLink v-if="user" to="/me" class="user-pill" title="进入我的">
          <span class="user-avatar">{{ user.name.slice(0, 1) }}</span>
          <span>{{ user.name }}</span>
        </NuxtLink>
        <template v-else>
          <NuxtLink to="/login" class="btn btn-outline btn-sm">登录</NuxtLink>
          <NuxtLink to="/login?mode=register" class="btn btn-primary btn-sm">注册</NuxtLink>
        </template>
      </div>
    </div>
  </header>
</template>