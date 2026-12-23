<template>
  <div class="cloud-divider" :class="{ compact }" aria-hidden="true">
    <svg class="cloud-wing cloud-wing-left" viewBox="0 0 200 28" fill="none">
      <path d="M2 21h48c7 0 12-2 16-6 3-3 3-7 0-9-3-2-7-1-8 2-1 2 1 4 3 4 4 0 7-3 8-7 2-5 8-8 13-6 4 1 6 4 6 8 0 3-2 5-5 5-2 0-4-2-3-4" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" />
      <path d="M96 15c5-6 13-7 18-3 3-5 10-7 15-4 3-4 9-4 12-1 4-5 12-4 15 0 4-3 10-2 13 2 3-3 8-2 10 1 2 3 0 6-3 6h-9" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" />
      <path d="M72 24h114" stroke="currentColor" stroke-width="0.8" stroke-linecap="round" opacity="0.5" />
    </svg>

    <span class="cloud-core">
      <span v-if="label" class="cloud-label">{{ label }}</span>
      <span v-else class="cloud-gem">✦</span>
    </span>

    <svg class="cloud-wing cloud-wing-right" viewBox="0 0 200 28" fill="none">
      <path d="M198 21h-48c-7 0-12-2-16-6-3-3-3-7 0-9 3-2 7-1 8 2 1 2-1 4-3 4-4 0-7-3-8-7-2-5-8-8-13-6-4 1-6 4-6 8 0 3 2 5 5 5 2 0 4-2 3-4" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" />
      <path d="M104 15c-5-6-13-7-18-3-3-5-10-7-15-4-3-4-9-4-12-1-4-5-12-4-15 0-4-3-10-2-13 2-3-3-8-2-10 1-2 3 0 6 3 6h9" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" />
      <path d="M128 24H14" stroke="currentColor" stroke-width="0.8" stroke-linecap="round" opacity="0.5" />
    </svg>
  </div>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    label?: string
    compact?: boolean
  }>(),
  { label: '', compact: false },
)
</script>