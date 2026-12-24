<script setup lang="ts">
const { refresh } = useCurrentUser()
const { init: initTheme } = useTheme()
onMounted(() => {
  initTheme()
  refresh().catch(() => {})
})

// 水合阶段 Nuxt 会按 SSR 属性校准 link[media]；水合完成后再同步一次主题，避免暗色样式被还原。
onNuxtReady(() => {
  initTheme()
})
</script>

<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>