<script setup lang="ts">
import { queryLedgerRows, type LedgerFilter, type LedgerSort } from '~/utils/ledger'

useHead({
  title: '应验簿 · 把说过的话记下来',
  meta: [
    { name: 'robots', content: 'noindex, nofollow' },
    { name: 'description', content: '应验簿：所有报告中的可验证断言集中到此，事后按时间回填是否应验，用于校准三师榜单与个人判断。' },
  ],
})

interface LedgerRow {
  id: string
  masterId: string
  masterName: string
  text: string
  horizon: 'short' | 'mid' | 'long'
  createdAt: string
  dueAt: string
  status: 'pending' | 'hit' | 'miss' | 'unknown'
  overdue: boolean
  resolvedAt: string | null
  readingId: string
  question: string | null
}

interface LedgerStats {
  total: number
  pending: number
  hit: number
  miss: number
  unknown: number
  overdue: number
}

const { user, refresh: refreshUser } = useCurrentUser()
const loading = ref(true)
const errorText = ref('')
const rows = ref<LedgerRow[]>([])
const stats = ref<LedgerStats>({ total: 0, pending: 0, hit: 0, miss: 0, unknown: 0, overdue: 0 })
const filter = ref<LedgerFilter>('all')
const sort = ref<LedgerSort>('dueAsc')
const q = ref('')
const busyId = ref('')
const actionMessage = ref('')

const horizonLabel: Record<string, string> = { short: '短期 · 1–3 个月', mid: '中期 · 3–12 个月', long: '长期 · 1 年以上' }
const statusLabel: Record<string, string> = { pending: '待应验', hit: '已应验', miss: '未应验', unknown: '说不清' }

async function load() {
  loading.value = true
  errorText.value = ''
  try {
    const res = await $fetch<{ ok: boolean; data: { stats: LedgerStats; items: LedgerRow[] } }>('/api/ledger')
    rows.value = res.data.items
    stats.value = res.data.stats
  } catch (error) {
    errorText.value = errorMessage(error, '应验簿读取失败，请稍后再试')
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  if (!user.value) await refreshUser().catch(() => {})
  await load()
})

watch(user, () => load())

const statusCounts = computed(() => {
  const counts: Record<LedgerFilter, number> = { all: rows.value.length, pending: 0, overdue: 0, hit: 0, miss: 0, unknown: 0 }
  for (const row of rows.value) {
    counts[row.status] += 1
    if (row.overdue) counts.overdue += 1
  }
  return counts
})

const filtered = computed(() => queryLedgerRows(rows.value, { filter: filter.value, query: q.value, sort: sort.value }))

const hasActiveFilter = computed(() => filter.value !== 'all' || q.value.trim() !== '')

const hitRateText = computed(() => {
  const decided = stats.value.hit + stats.value.miss
  if (!decided) return '—'
  return `${Math.round((stats.value.hit / decided) * 100)}%`
})

const filterOptions: Array<{ value: LedgerFilter; label: string }> = [
  { value: 'all', label: '全部' },
  { value: 'pending', label: '待应验' },
  { value: 'overdue', label: '已逾期' },
  { value: 'hit', label: '已应验' },
  { value: 'miss', label: '未应验' },
  { value: 'unknown', label: '说不清' },
]

const sortOptions: Array<{ value: LedgerSort; label: string }> = [
  { value: 'dueAsc', label: '应验窗口 · 最近先到' },
  { value: 'dueDesc', label: '应验窗口 · 最远先看' },
  { value: 'newest', label: '登记时间 · 最新在前' },
  { value: 'oldest', label: '登记时间 · 最早在前' },
]

function resetView() {
  q.value = ''
  filter.value = 'all'
}

async function resolve(row: LedgerRow, status: LedgerRow['status']) {
  if (busyId.value) return
  busyId.value = row.id
  errorText.value = ''
  actionMessage.value = ''
  try {
    await $fetch(`/api/ledger/${row.id}`, { method: 'PATCH', body: { status } })
    actionMessage.value = `已把「${row.text.slice(0, 18)}…」标记为${statusLabel[status]}。`
    await load()
  } catch (error) {
    errorText.value = errorMessage(error, '回填失败，请稍后再试')
  } finally {
    busyId.value = ''
  }
}
</script>

<template>
  <div class="container">
    <div class="page-head">
      <p class="breadcrumb"><NuxtLink to="/">首页</NuxtLink><span>/</span><span>应验簿</span></p>
      <div class="page-head-row">
        <div>
          <h1 class="page-title">应验簿</h1>
          <p class="page-desc">
            报告里所有可验证的断言都会自动进入这里。事后回填「已应验 / 未应验 / 说不清」，不删除、不修改原话；这是校准三师排名与自我判断的唯一依据。
          </p>
        </div>
      </div>
    </div>

    <div v-if="!user" class="notice-box" style="margin-bottom: 24px">
      <div>
        <strong>当前是匿名访客。</strong>下面展示的是这台设备上的应验记录；登录后会把账号记录与当前设备记录合并，跨设备也能查看。
      </div>
      <NuxtLink to="/login" class="btn btn-primary btn-sm">登录保留</NuxtLink>
    </div>

    <div class="ledger-stats" aria-label="应验概览">
      <div class="ledger-stat">
        <strong>{{ stats.pending }}</strong>
        <span>待应验</span>
      </div>
      <div class="ledger-stat overdue">
        <strong>{{ stats.overdue }}</strong>
        <span>已逾期 · 尽快回填</span>
      </div>
      <div class="ledger-stat hit">
        <strong>{{ stats.hit }}</strong>
        <span>已应验</span>
      </div>
      <div class="ledger-stat miss">
        <strong>{{ stats.miss }}</strong>
        <span>未应验</span>
      </div>
      <div class="ledger-stat rate">
        <strong>{{ hitRateText }}</strong>
        <span>应验率 · 说不清 {{ stats.unknown }} 条不计入</span>
      </div>
    </div>

    <div class="ledger-layout">
      <aside class="ledger-side">
        <div class="card card-pad ledger-controls">
          <div class="ledger-control-head">
            <h3>筛选与查找</h3>
            <button v-if="hasActiveFilter" type="button" class="ledger-reset-link" @click="resetView">清空</button>
          </div>
          <label class="field-label" for="ledger-search">搜索</label>
          <div class="ledger-search-wrap">
            <input id="ledger-search" v-model="q" type="search" class="input" placeholder="搜断言、问事或先生…" autocomplete="off" />
          </div>
          <div class="filter-tabs ledger-filter-tabs">
            <button
              v-for="item in filterOptions"
              :key="item.value"
              type="button"
              class="filter-tab"
              :class="{ active: filter === item.value, overdue: item.value === 'overdue' }"
              @click="filter = item.value"
            >
              {{ item.label }} {{ statusCounts[item.value] }}
            </button>
          </div>
          <label class="field-label" for="ledger-sort">排序</label>
          <select id="ledger-sort" v-model="sort" class="select">
            <option v-for="item in sortOptions" :key="item.value" :value="item.value">{{ item.label }}</option>
          </select>
        </div>
        <div class="card card-pad ledger-guide" style="margin-top: 14px">
          <h3 style="font-family: var(--font-serif); font-size: 18px; letter-spacing: 0.05em; margin-bottom: 8px">怎么回填</h3>
          <ul class="prose-list">
            <li>到设定的时间窗口再判断，不要当天凭印象。</li>
            <li>只判断原话是否发生，不替它找补。</li>
            <li>「说不清」也算诚实选项，不计入应验率分母。</li>
            <li>回填后不可撤销，避免事后改口。</li>
          </ul>
        </div>
      </aside>

      <section class="ledger-main" aria-label="应验记录">
        <p v-if="actionMessage" class="status-message success" style="margin-bottom: 14px">{{ actionMessage }}</p>
        <p v-if="errorText" class="status-message error" style="margin-bottom: 14px">{{ errorText }}</p>

        <div v-if="loading" class="empty-state">
          <strong>正在读取应验簿…</strong>
        </div>
        <div v-else-if="!rows.length" class="empty-state">
          <strong>应验簿还是空的</strong>
          <p>去首页提一个具体问题，报告里的可验证断言会自动记到这里。</p>
          <div style="margin-top: 16px"><NuxtLink to="/divine" class="btn btn-primary">去问一件事</NuxtLink></div>
        </div>
        <div v-else-if="!filtered.length" class="empty-state">
          <strong>没有找到匹配的应验记录</strong>
          <p>换个关键词，或清空搜索与状态筛选再看看。</p>
          <div style="margin-top: 16px"><button type="button" class="btn btn-outline btn-sm" @click="resetView">清空搜索与筛选</button></div>
        </div>
        <template v-else>
          <div class="ledger-result-bar">
            <span>共 {{ rows.length }} 条 · 当前显示 {{ filtered.length }} 条</span>
            <span v-if="hasActiveFilter">已按关键词或状态筛选</span>
            <span v-else>按{{ sortOptions.find((item) => item.value === sort)?.label }}排列</span>
          </div>
          <div class="claim-cards">
            <article v-for="row in filtered" :key="row.id" class="claim-card" :class="{ 'is-overdue': row.overdue }">
              <div class="claim-card-top">
                <div style="display: flex; gap: 6px; flex-wrap: wrap; align-items: center">
                  <span class="tag tag-red">{{ row.masterName }}</span>
                  <span class="tag">{{ horizonLabel[row.horizon] }}</span>
                  <span class="tag" :class="row.status === 'hit' ? 'tag-good' : row.status === 'miss' ? 'tag-bad' : row.status === 'unknown' ? 'tag-warn' : 'tag-gold'">
                    {{ statusLabel[row.status] }}
                  </span>
                  <span v-if="row.overdue" class="tag tag-warn">已逾期</span>
                </div>
                <span class="form-hint" :class="{ 'ledger-due-overdue': row.overdue }">应验窗口至 {{ formatDate(row.dueAt) }}</span>
              </div>
              <p class="claim-text">{{ row.text }}</p>
              <div class="claim-meta">
                <span>出自问事「{{ row.question || '未命名问事' }}」</span>
                <span>登记于 {{ formatDate(row.createdAt) }}</span>
                <NuxtLink v-if="row.readingId" :to="`/reading/${row.readingId}`" style="color: var(--red); text-decoration: underline">看原报告 →</NuxtLink>
              </div>
              <div v-if="row.status === 'pending'" class="claim-actions">
                <button type="button" class="btn btn-primary btn-sm" :disabled="busyId === row.id" @click="resolve(row, 'hit')">已应验</button>
                <button type="button" class="btn btn-outline btn-sm" :disabled="busyId === row.id" @click="resolve(row, 'miss')">未应验</button>
                <button type="button" class="btn btn-ghost btn-sm" :disabled="busyId === row.id" @click="resolve(row, 'unknown')">说不清</button>
              </div>
              <div v-else class="claim-resolved">
                <span v-if="row.status === 'hit'">已在 {{ row.resolvedAt ? formatDate(row.resolvedAt) : '—' }} 确认应验。</span>
                <span v-else-if="row.status === 'miss'">已在 {{ row.resolvedAt ? formatDate(row.resolvedAt) : '—' }} 确认未应验。</span>
                <span v-else>已标记为说不清，不计入应验率。</span>
                <button
                  type="button"
                  class="claim-remark"
                  :disabled="busyId === row.id"
                  @click="resolve(row, 'pending')"
                >改判 / 撤回</button>
              </div>
            </article>
          </div>
        </template>
      </section>
    </div>
  </div>
</template>
