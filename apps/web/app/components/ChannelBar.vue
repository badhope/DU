<script setup lang="ts">
import { findNavGroupForPath, isNavItemActive } from '~/utils/navigation'

const route = useRoute()
const rawGroup = computed(() => findNavGroupForPath(route.path, route.query))
// 排盘页内部已有同步 URL 的三套页签，不再叠加第二条频道栏，避免两排相同入口同时出现。
const group = computed(() => (rawGroup.value?.id === 'chart' ? null : rawGroup.value))
</script>

<template>
  <nav v-if="group" class="channel-bar" :aria-label="`${group.label}频道导航`">
    <div class="container channel-inner">
      <div class="channel-brand">
        <span class="channel-glyph">{{ group.glyph }}</span>
        <div>
          <strong>{{ group.label }}</strong>
          <span>{{ group.tagline }}</span>
        </div>
      </div>
      <div class="channel-links">
        <NuxtLink
          v-for="item in group.items"
          :key="item.id"
          :to="item.to"
          class="channel-link"
          :class="{ active: isNavItemActive(item, route.path, route.query) }"
          :aria-current="isNavItemActive(item, route.path, route.query) ? 'page' : undefined"
        >
          <span class="channel-link-glyph">{{ item.glyph }}</span>
          {{ item.label }}
        </NuxtLink>
      </div>
    </div>
  </nav>
</template>