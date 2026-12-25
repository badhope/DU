<script setup lang="ts">
useHead({
  title: '三师与榜单',
  meta: [{ name: 'description', content: 'Augur 三师介绍：子平八字沈砚舟、梅花易数梅叟、紫微斗数观星女史，以及基于用户投票与应验簿的公开榜单。' }],
})

interface MasterStats {
  rating: number
  matches: number
  wins: number
  losses: number
  draws: number
  claimsResolved: number
  claimsHit: number
  claimsMiss: number
  winRate: number | null
  wilsonLower: number | null
  claimRate: number | null
  tier: string
}
interface MasterItem {
  id: string
  name: string
  title: string
  glyph: string
  school: string
  status: string
  kernel: string
  books: string[]
  method: string
  persona: string
  style: string[]
  safety: string[]
  stats: MasterStats
}

const route = useRoute()
const router = useRouter()
const { data: res } = await useFetch<{ ok: boolean; data: { totalVotes: number; masters: MasterItem[] } }>('/api/masters')
const masters = computed(() => res.value?.data.masters ?? [])
const totalVotes = computed(() => res.value?.data.totalVotes ?? 0)
const active = computed(() => masters.value.filter((m) => m.status === 'active'))
const planned = computed(() => masters.value.filter((m) => m.status !== 'active'))
const ranked = computed(() =>
  [...masters.value].sort((a, b) => {
    if (a.stats.tier !== b.stats.tier) return a.stats.tier === '在榜' ? -1 : 1
    return b.stats.rating - a.stats.rating
  }),
)

type MastersView = 'intro' | 'ranking'
const activeView = ref<MastersView>(String(route.query.view ?? '') === 'ranking' ? 'ranking' : 'intro')
const viewTabs = computed(() => [
  { id: 'intro', label: '三师介绍', glyph: '师', meta: '门派、方法与语气', count: active.value.length },
  { id: 'ranking', label: '公开榜单', glyph: '榜', meta: '积分与应验率', count: totalVotes.value },
])

function chooseView(value: string) {
  if (value !== 'intro' && value !== 'ranking') return
  if (activeView.value === value) return
  activeView.value = value
  router.replace({ query: value === 'ranking' ? { view: 'ranking' } : {} })
}

watch(
  () => route.fullPath,
  () => {
    if (route.path !== '/masters') return
    activeView.value = String(route.query.view ?? '') === 'ranking' ? 'ranking' : 'intro'
  },
)

function rateText(rate: number | null) {
  if (rate === null || rate === undefined) return '样本不足'
  return `${Math.round(rate * 100)}%`
}
</script>

<template>
  <div class="container">
    <div class="page-head page-head-with-tabs">
      <p class="breadcrumb"><NuxtLink to="/">首页</NuxtLink><span>/</span><span>三师与榜单</span></p>
      <h1 class="page-title">三师，三种门派</h1>
      <p class="page-desc">
        不争“谁最准”，先让每个门派把本体系的盘面说清楚。用户投票决定榜单相对位置，应验簿回填记录长期命中情况；样本不足时只展示样本数，不用小样本制造准确率幻觉。
      </p>

      <SectionTabs
        :model-value="activeView"
        :items="viewTabs"
        aria-label="三师视图"
        @update:model-value="chooseView"
      />
    </div>

    <!-- 三师介绍 -->
    <template v-if="activeView === 'intro'">
      <section class="section-tight masters-view-panel" style="padding-top: 0">
        <div class="master-profile-grid">
          <article v-for="master in active" :key="master.id" class="master-profile">
            <div class="master-profile-head">
              <span class="master-glyph" :class="master.id">{{ master.glyph }}</span>
              <div>
                <h3>{{ master.name }}</h3>
                <p class="title">{{ master.school }} · {{ master.title }}</p>
              </div>
            </div>
            <p class="method">{{ master.method }}</p>
            <p class="form-hint" style="margin-top: 12px"><strong>性格与语气：</strong>{{ master.persona }}</p>
            <div class="master-books">
              <span v-for="book in master.books" :key="book" class="tag tag-gold">《{{ book }}》</span>
              <span v-for="item in master.style" :key="item" class="tag">{{ item }}</span>
            </div>
            <div class="master-stats-row">
              <div class="master-stat">
                <strong>{{ master.stats.rating }}</strong>
                <span>积分</span>
              </div>
              <div class="master-stat">
                <strong>{{ master.stats.matches }}</strong>
                <span>已被投票场次</span>
              </div>
              <div class="master-stat">
                <strong>{{ rateText(master.stats.claimRate) }}</strong>
                <span>应验率</span>
              </div>
            </div>
          </article>
        </div>
        <p class="form-hint" style="margin-top: 16px">
          想看积分、胜负与应验率的完整对照，切到
          <button type="button" class="link-reset" @click="chooseView('ranking')">公开榜单</button>。
        </p>
      </section>

      <section v-if="planned.length" class="section-tight">
        <div class="section-head">
          <div>
            <p class="eyebrow">规划中 · 未完成算法校验前不出盘</p>
            <h2 class="section-title">先有可复核的例题，再谈上线</h2>
          </div>
        </div>
        <div class="grid-3">
          <article v-for="master in planned" :key="master.id" class="card card-pad">
            <div style="display: flex; gap: 12px; align-items: center">
              <span class="master-glyph">{{ master.glyph }}</span>
              <div>
                <h3 style="font-family: var(--font-serif); font-size: 19px">{{ master.name }}</h3>
                <p class="form-hint">{{ master.school }} · 规划中</p>
              </div>
            </div>
            <p class="form-hint" style="margin-top: 12px; line-height: 1.8">{{ master.method }}</p>
            <div class="master-books">
              <span v-for="book in master.books" :key="book" class="tag">《{{ book }}》</span>
            </div>
          </article>
        </div>
      </section>
    </template>

    <!-- 公开榜单 -->
    <section v-else class="section-tight masters-view-panel" style="padding-top: 0">
      <div class="section-head">
        <div>
          <p class="eyebrow">公开榜单 · 共 {{ totalVotes }} 票</p>
          <h2 class="section-title">按威尔逊下界排序，不按“胜率最高”</h2>
          <p class="section-desc">
            每场报告可投一票：甲、乙或平手。积分按 ELO 更新；胜率与应验率需满 5 个有效样本后才显示，并使用威尔逊下界控制小样本波动。
          </p>
        </div>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>排名</th>
              <th>大师</th>
              <th>门派</th>
              <th>状态</th>
              <th>积分</th>
              <th>场次</th>
              <th>胜 / 负 / 平</th>
              <th>胜率</th>
              <th>应验（命中 / 已回填）</th>
              <th>应验率</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(master, index) in ranked" :key="master.id">
              <td>{{ index + 1 }}</td>
              <td><strong>{{ master.name }}</strong></td>
              <td>{{ master.school }}</td>
              <td>
                <span class="tag" :class="master.stats.tier === '在榜' ? 'tag-good' : 'tag-warn'">{{ master.stats.tier }}</span>
              </td>
              <td>{{ master.stats.rating }}</td>
              <td>{{ master.stats.matches }}</td>
              <td>{{ master.stats.wins }} / {{ master.stats.losses }} / {{ master.stats.draws }}</td>
              <td>
                {{ rateText(master.stats.winRate) }}
                <span v-if="master.stats.wilsonLower !== null" class="form-hint">（下界 {{ Math.round(master.stats.wilsonLower * 100) }}%）</span>
              </td>
              <td>{{ master.stats.claimsHit }} / {{ master.stats.claimsResolved }}</td>
              <td>{{ rateText(master.stats.claimRate) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="form-hint" style="margin-top: 12px">
        说明：票数反映用户主观认同，不等于预测准确率；应验率来自用户自行回填，只统计“已应验 / 未应验”，不含“说不清”。榜单不用于任何付费排序或营销承诺。
      </p>
      <div style="margin-top: 14px">
        <NuxtLink to="/articles" class="btn btn-outline btn-sm">读方法论文章 →</NuxtLink>
      </div>
    </section>
  </div>
</template>