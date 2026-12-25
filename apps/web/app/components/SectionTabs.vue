<script setup lang="ts">
interface SectionTabItem {
  id: string
  label: string
  glyph?: string
  meta?: string
  count?: number
}

defineProps<{
  items: SectionTabItem[]
  modelValue: string
  ariaLabel?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()
</script>

<template>
  <div class="section-tabs" role="tablist" :aria-label="ariaLabel || '视图切换'">
    <button
      v-for="item in items"
      :key="item.id"
      type="button"
      class="section-tab"
      :class="{ active: modelValue === item.id }"
      role="tab"
      :aria-selected="modelValue === item.id"
      @click="emit('update:modelValue', item.id)"
    >
      <span v-if="item.glyph" class="section-tab-glyph">{{ item.glyph }}</span>
      <span class="section-tab-copy">
        <strong>{{ item.label }}</strong>
        <small v-if="item.meta">{{ item.meta }}</small>
      </span>
      <span v-if="typeof item.count === 'number'" class="section-tab-count">{{ item.count }}</span>
    </button>
  </div>
</template>