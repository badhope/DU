<script setup lang="ts">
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
  resolvedAt: string | null
  readingId: string
  question: string | null
}

const { user, refresh: refreshUser } = useCurrentUser()
const loading = ref(true)
const errorText = ref('')
const rows = ref<LedgerRow[]>([])
const filter = ref<'all' | 'pending' | 'resolved'>('all')
const busyId = ref('')
const actionMessage = ref('')

const horizonLabel: Record<string, string> = { short: '短期 · 1–3 个月', mid: '中期 · 3–12 个月', long: '长期 · 1 年以上' }
const statusLabel: Record<string, string> = { pending: '待应验', hit: '已应验', miss: '未应验', unknown: '说不清' }

async function load() {
  loading.value = true
  errorText.value = ''
  try {
    const res = await $fetch<{ ok: boolean; data: { items: LedgerRow[] } }>('/api/ledger')
    rows.value = res.data.items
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

const filtered = computed(() => {
  if (filter.value === 'pending') return rows.value.filter((row) => row.status === 'pending')
  if (filter.value === 'resolved') return rows.value.filter((row) => row.status !== 'pending')
  return rows.value
})
const pendingCount = computed(() => rows.value.filter((row) => row.status === 'pending').length)
const resolvedCount = computed(() => rows.value.filter((row) => row.status !== 'pending').length)

async function resolve(row: LedgerRow, status: 'hit' | 'miss' | 'unknown') {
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

    <div class="ledger-layout">
      <aside class="ledger-side">
        <div class="filter-tabs" style="margin: 0 0 14px">
          <button type="button" class="filter-tab" :class="{ active: filter === 'all' }" @click="filter = 'all'">全部（{{ rows.length }}）</button>
          <button type="button" class="filter-tab" :class="{ active: filter === 'pending' }" @click="filter = 'pending'">待应验（{{ pendingCount }}）</button>
          <button type="button" class="filter-tab" :class="{ active: filter === 'resolved' }" @click="filter = 'resolved'">已回填（{{ resolvedCount }}）</button>
        </div>
        <div class="card card-pad">
          <h3 style="font-family: var(--font-serif); font-size: 18px; letter-spacing: 0.05em; margin-bottom: 8px">怎么回填</h3>
          <ul class="prose-list">
            <li>到设定的时间窗口再判断，不要当天凭印象。</li>
            <li>只判断原话是否发生，不替它找补。</li>
            <li>「说不清」也算诚实选项，不计入应验率分母。</li>
            <li>回填后不可撤销，避免事后改口。</li>
          </ul>
        </div>
        <p v-if="actionMessage" class="status-message success" style="margin-top: 14px">{{ actionMessage }}</p>
        <p v-if="errorText" class="status-message error" style="margin-top: 14px">{{ errorText }}</p>
      </aside>

      <main>
        <div v-if="loading" class="empty-state">
          <strong>正在读取应验簿…</strong>
        </div>
        <div v-else-if="!filtered.length" class="empty-state">
          <strong>{{ rows.length ? '当前筛选下没有记录' : '应验簿还是空的' }}</strong>
          <p>去首页提一个具体问题，报告里的可验证断言会自动记到这里。</p>
          <div style="margin-top: 16px"><NuxtLink to="/divine" class="btn btn-primary">去问一件事</NuxtLink></div>
        </div>
        <div v-else class="claim-cards">
          <article v-for="row in filtered" :key="row.id" class="claim-card">
            <div class="claim-card-top">
              <div style="display: flex; gap: 6px; flex-wrap: wrap; align-items: center">
                <span class="tag tag-red">{{ row.masterName }}</span>
                <span class="tag">{{ horizonLabel[row.horizon] }}</span>
                <span class="tag" :class="row.status === 'hit' ? 'tag-good' : row.status === 'miss' ? 'tag-bad' : row.status === 'unknown' ? 'tag-warn' : 'tag-gold'">
                  {{ statusLabel[row.status] }}
                </span>
              </div>
              <span class="form-hint">应验窗口至 {{ formatDate(row.dueAt) }}</span>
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
            </div>
          </article>
        </div>
      </main>
    </div>
  </div>
</template>