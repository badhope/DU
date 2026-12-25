<script setup lang="ts">
const route = useRoute()

const items = [
  { to: '/divine', glyph: '问', label: '问事', match: ['/divine'] },
  { to: '/oracle', glyph: '签', label: '摇签', match: ['/oracle'] },
  { to: '/chart', glyph: '盘', label: '排盘', match: ['/chart'] },
  { to: '/library', glyph: '典', label: '典籍', match: ['/library', '/knowledge', '/masters'] },
  { to: '/me', glyph: '我', label: '我的', match: ['/me', '/ledger'] },
]

function isActive(match: string[]) {
  return match.some((path) => route.path === path || route.path.startsWith(`${path}/`))
}
</script>

<template>
  <nav class="mobile-nav" aria-label="移动端快捷导航">
    <NuxtLink
      v-for="item in items"
      :key="item.to"
      :to="item.to"
      :class="{ 'is-current': isActive(item.match) }"
      :aria-current="isActive(item.match) ? 'page' : undefined"
    >
      <span class="m-icon">{{ item.glyph }}</span>
      {{ item.label }}
    </NuxtLink>
  </nav>
</template>