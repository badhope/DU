<script setup lang="ts">
const { refresh } = useCurrentUser()
onMounted(() => {
  refresh().catch(() => {})
})
</script>

<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>