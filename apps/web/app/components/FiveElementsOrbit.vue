<template>
  <div class="wuxing-orbit" :class="{ compact }">
    <div class="wuxing-stage">
      <div class="wuxing-aura" aria-hidden="true"></div>
      <svg class="wuxing-lines" viewBox="0 0 300 300" aria-hidden="true">
        <circle cx="150" cy="150" r="122" class="wx-ring wx-ring-outer" />
        <circle cx="150" cy="150" r="94" class="wx-ring wx-ring-inner" />
        <line
          v-for="(line, i) in generationLines"
          :key="`gen-${i}`"
          :x1="line.x1"
          :y1="line.y1"
          :x2="line.x2"
          :y2="line.y2"
          class="wx-line wx-line-generate"
        />
        <line
          v-for="(line, i) in overcomeLines"
          :key="`over-${i}`"
          :x1="line.x1"
          :y1="line.y1"
          :x2="line.x2"
          :y2="line.y2"
          class="wx-line wx-line-overcome"
        />
      </svg>

      <div class="wx-center" aria-live="polite">
        <strong>{{ active.char }}</strong>
        <span>{{ active.phrase }}</span>
      </div>

      <button
        v-for="(item, index) in elements"
        :key="item.char"
        type="button"
        class="wx-node"
        :class="[item.tone, { active: activeIndex === index }]"
        :style="nodeStyle(index)"
        :aria-pressed="activeIndex === index"
        :aria-label="`${item.char}，${item.trait}，${item.phrase}`"
        @click="activeIndex = index"
        @mouseenter="activeIndex = index"
        @focus="activeIndex = index"
      >
        <strong>{{ item.char }}</strong>
        <span>{{ item.trait }}</span>
      </button>
    </div>

    <div class="wuxing-legend">
      <p><i class="legend-dot dot-gen"></i><span><b>相生</b>木生火 · 火生土 · 土生金 · 金生水 · 水生木</span></p>
      <p><i class="legend-dot dot-over"></i><span><b>相克</b>木克土 · 土克水 · 水克火 · 火克金 · 金克木</span></p>
    </div>
  </div>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ compact?: boolean }>(), { compact: false })

interface ElementItem {
  char: string
  trait: string
  phrase: string
  tone: string
}

const elements: ElementItem[] = [
  { char: '木', trait: '生发', phrase: '木生火', tone: 'wx-wood' },
  { char: '火', trait: '明照', phrase: '火生土', tone: 'wx-fire' },
  { char: '土', trait: '承载', phrase: '土生金', tone: 'wx-earth' },
  { char: '金', trait: '收敛', phrase: '金生水', tone: 'wx-metal' },
  { char: '水', trait: '潜流', phrase: '水生木', tone: 'wx-water' },
]

const activeIndex = ref(0)
const active = computed(() => elements[activeIndex.value] ?? elements[0]!)

const CENTER = 150
const RADIUS = 94

function pointAt(index: number) {
  const angle = (index * Math.PI * 2) / elements.length - Math.PI / 2
  return {
    x: Number((CENTER + RADIUS * Math.cos(angle)).toFixed(2)),
    y: Number((CENTER + RADIUS * Math.sin(angle)).toFixed(2)),
  }
}

const generationLines = elements.map((_, index) => {
  const from = pointAt(index)
  const to = pointAt((index + 1) % elements.length)
  return { x1: from.x, y1: from.y, x2: to.x, y2: to.y }
})

const overcomeLines = elements.map((_, index) => {
  const from = pointAt(index)
  const to = pointAt((index + 2) % elements.length)
  return { x1: from.x, y1: from.y, x2: to.x, y2: to.y }
})

function nodeStyle(index: number) {
  const angle = (index * Math.PI * 2) / elements.length - Math.PI / 2
  return {
    left: `${50 + 36 * Math.cos(angle)}%`,
    top: `${50 + 36 * Math.sin(angle)}%`,
  }
}
</script>