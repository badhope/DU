<template>
  <div class="bagua-wheel" :class="{ compact }">
    <div class="bagua-stage">
      <div class="bagua-halo" aria-hidden="true"></div>
      <div class="bagua-orbit-line orbit-line-1" aria-hidden="true"></div>
      <div class="bagua-orbit-line orbit-line-2" aria-hidden="true"></div>
      <div class="bagua-orbit-line orbit-line-3" aria-hidden="true"></div>

      <div class="bagua-center" aria-live="polite">
        <span class="bagua-taiji" aria-hidden="true">☯</span>
        <strong>{{ active.name }}</strong>
        <span>{{ active.nature }} · {{ active.element }}</span>
      </div>

      <button
        v-for="(item, index) in trigrams"
        :key="item.name"
        type="button"
        class="bagua-node"
        :class="[item.tone, { active: activeIndex === index }]"
        :style="nodeStyle(index)"
        :aria-pressed="activeIndex === index"
        :aria-label="`${item.name}卦，${item.nature}，${item.element}，${item.keywords.join('、')}`"
        @click="activeIndex = index"
        @mouseenter="activeIndex = index"
        @focus="activeIndex = index"
      >
        <span class="bagua-symbol" aria-hidden="true">{{ item.symbol }}</span>
        <span class="bagua-name">{{ item.name }}</span>
      </button>
    </div>

    <div class="bagua-readout" aria-live="polite">
      <div class="bagua-readout-head">
        <span class="bagua-readout-name">{{ active.name }}卦</span>
        <span class="bagua-readout-meta">{{ active.nature }} · {{ active.element }} · {{ active.direction }}</span>
      </div>
      <p>{{ active.text }}</p>
      <div class="bagua-keywords">
        <span v-for="word in active.keywords" :key="word">{{ word }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ compact?: boolean }>(), { compact: false })

interface Trigram {
  name: string
  symbol: string
  nature: string
  element: string
  direction: string
  tone: string
  keywords: string[]
  text: string
}

const trigrams: Trigram[] = [
  {
    name: '乾',
    symbol: '☰',
    nature: '天',
    element: '金',
    direction: '西北',
    tone: 'tone-gold',
    keywords: ['刚健', '开创', '自强'],
    text: '三阳并进，象天行之健。提醒人先把方向和骨架立住，再谈速度；势盛之时更要留一分敬畏。',
  },
  {
    name: '兑',
    symbol: '☱',
    nature: '泽',
    element: '金',
    direction: '正西',
    tone: 'tone-silver',
    keywords: ['悦纳', '沟通', '兑现'],
    text: '泽上有水，润物而悦。它关乎表达与约定：说出口的话要能落地，欢喜之中也要有分寸。',
  },
  {
    name: '离',
    symbol: '☲',
    nature: '火',
    element: '火',
    direction: '正南',
    tone: 'tone-red',
    keywords: ['光明', '洞察', '依附'],
    text: '外明内虚，如灯火照物。看得清不等于抓得住，离卦提醒人借光而行，也别忘了给自己添柴。',
  },
  {
    name: '震',
    symbol: '☳',
    nature: '雷',
    element: '木',
    direction: '正东',
    tone: 'tone-jade',
    keywords: ['动发', '破局', '惊醒'],
    text: '一阳初动，雷出地奋。适合打破僵局、迈出第一步；先动而后有节，才能把惊雷化成春雨。',
  },
  {
    name: '巽',
    symbol: '☴',
    nature: '风',
    element: '木',
    direction: '东南',
    tone: 'tone-teal',
    keywords: ['渗透', '顺势', '柔入'],
    text: '风行无孔不入，柔而能达。它教人用细水长流的方式推进，不硬碰，却在不知不觉间改变局面。',
  },
  {
    name: '坎',
    symbol: '☵',
    nature: '水',
    element: '水',
    direction: '正北',
    tone: 'tone-blue',
    keywords: ['潜流', '韧智', '涉险'],
    text: '水洊至，习坎。险处不是绝路，而是反复练习心性的关口；守住内在的流动，才不会被困局凝住。',
  },
  {
    name: '艮',
    symbol: '☶',
    nature: '山',
    element: '土',
    direction: '东北',
    tone: 'tone-earth',
    keywords: ['止定', '蓄势', '边界'],
    text: '兼山为艮，止于其所。知道什么时候停下来，是一种主动；边界清楚，力气才不致散失。',
  },
  {
    name: '坤',
    symbol: '☷',
    nature: '地',
    element: '土',
    direction: '西南',
    tone: 'tone-amber',
    keywords: ['承载', '包容', '厚德'],
    text: '地势坤，厚德载物。它不争先，却能成全万物；先把根扎稳，再等时节自来。',
  },
]

const activeIndex = ref(0)
const active = computed(() => trigrams[activeIndex.value] ?? trigrams[0]!)

function nodeStyle(index: number) {
  const angle = (index * Math.PI * 2) / trigrams.length - Math.PI / 2
  return {
    left: `${50 + 43 * Math.cos(angle)}%`,
    top: `${50 + 43 * Math.sin(angle)}%`,
  }
}
</script>