<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()

const statusCode = computed(() => props.error?.statusCode ?? 500)
const isNotFound = computed(() => statusCode.value === 404)
const title = computed(() => (isNotFound.value ? '这一页没有找到' : '页面暂时出了点问题'))

useHead({
  title: computed(() => `${statusCode.value} · ${title.value}`),
})

function goHome() {
  clearError({ redirect: '/' })
}
function goBack() {
  clearError()
  if (import.meta.client && window.history.length > 1) window.history.back()
  else navigateTo('/')
}
</script>

<template>
  <div class="error-page">
    <div class="container container-narrow" style="text-align: center; padding: 90px 20px 80px">
      <p class="eyebrow">Augur · {{ statusCode }}</p>
      <h1 style="font-family: var(--font-serif); font-size: clamp(36px, 7vw, 56px); letter-spacing: 0.1em; margin: 14px 0 10px">{{ title }}</h1>
      <p class="page-desc" style="margin-left: auto; margin-right: auto">
        {{ isNotFound ? '链接可能写错了，或这页内容已经搬走。可以回首页、去典籍阅览室，或者直接问一件事。' : '服务临时异常，我们已经记录。可以刷新重试，或稍后再来。' }}
      </p>
      <div style="display: flex; gap: 10px; justify-content: center; margin-top: 26px; flex-wrap: wrap">
        <button type="button" class="btn btn-primary" @click="goHome">返回首页</button>
        <button type="button" class="btn btn-outline" @click="goBack">{{ isNotFound ? '返回上一页' : '刷新重试' }}</button>
        <NuxtLink v-if="isNotFound" to="/library" class="btn btn-ghost">去典籍阅览室</NuxtLink>
      </div>
    </div>
  </div>
</template>