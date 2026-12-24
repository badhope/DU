<script setup lang="ts">
const props = defineProps<{ content: string }>()
const blocks = computed(() => parseArticleMarkdown(props.content))
const inline = (text: string) => renderInlineMarkdown(text)
</script>

<template>
  <div class="article-body">
    <template v-for="(block, index) in blocks" :key="index">
      <h2 v-if="block.type === 'h2'" v-html="inline(block.text ?? '')" />
      <h3 v-else-if="block.type === 'h3'" v-html="inline(block.text ?? '')" />
      <blockquote v-else-if="block.type === 'quote'" v-html="inline(block.text ?? '')" />
      <ul v-else-if="block.type === 'ul'">
        <li v-for="(item, i) in block.items" :key="i" v-html="inline(item)" />
      </ul>
      <ol v-else-if="block.type === 'ol'">
        <li v-for="(item, i) in block.items" :key="i" v-html="inline(item)" />
      </ol>
      <p v-else v-html="inline(block.text ?? '')" />
    </template>
  </div>
</template>