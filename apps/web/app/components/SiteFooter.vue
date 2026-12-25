<script setup lang="ts">
import { NAV_GROUPS } from '~/utils/navigation'

const group = (id: string) => NAV_GROUPS.find((item) => item.id === id)!
const askAndChart = computed(() => [...group('ask').items, ...group('chart').items])
const canonAndJournal = computed(() => [...group('canon').items, ...group('journal').items])
</script>

<template>
  <footer class="site-footer">
    <div class="container">
      <div class="footer-grid">
        <div class="footer-brand">
          <NuxtLink to="/" class="brand">
            <span class="brand-seal">A</span>
            <span class="brand-text">
              <span class="brand-name">Augur</span>
              <span class="brand-sub">观兆问事</span>
            </span>
          </NuxtLink>
          <p>以确定性排盘为事实底座的传统文化研究与自省平台。先算事实，再看分歧，每条引文都能回到古籍原文。</p>
        </div>
        <div class="footer-col">
          <h5>问占 · 排盘</h5>
          <NuxtLink v-for="item in askAndChart" :key="item.id" :to="item.to">{{ item.label }}</NuxtLink>
        </div>
        <div class="footer-col">
          <h5>典籍 · 手记</h5>
          <NuxtLink v-for="item in canonAndJournal" :key="item.id" :to="item.to">{{ item.label }}</NuxtLink>
        </div>
        <div class="footer-col">
          <h5>我的与说明</h5>
          <NuxtLink to="/me">我的档案</NuxtLink>
          <NuxtLink to="/about">定位与边界</NuxtLink>
          <NuxtLink to="/about#boundary">安全与边界</NuxtLink>
          <NuxtLink to="/about#privacy">隐私与数据</NuxtLink>
          <NuxtLink to="/about#tech">技术与开源</NuxtLink>
        </div>
      </div>
      <div class="footer-bottom">
        <span>© 2026 Augur · 传统文化研究与自省工具，不构成医疗、法律或投资建议。</span>
        <span>古籍原文为公版文献，仅作文化研究；报告由本地规则与可选 AI 会诊生成，请理性参考。</span>
      </div>
    </div>
  </footer>
</template>