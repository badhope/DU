<script setup lang="ts">
useHead({
  title: '运营后台',
  meta: [{ name: 'robots', content: 'noindex, nofollow' }],
})

type AdminRoleValue = 'user' | 'operator' | 'admin' | 'owner'

interface OverviewPayload {
  corpus: { books: number; chapters: number; chars: number }
  counts: {
    readings: number
    users: number
    claims: number
    votes: number
    safety: number
    profiles: number
    savedCharts: number
    articles: number
  }
  usage: { total: number; tokensIn: number; tokensOut: number; cost: number }
  recentReadings: Array<{ id: string; domain: string; engine: string; createdAt: string }>
  safetyEvents: Array<{ id: string; level: string; category: string; createdAt: string }>
  auditLogs: Array<{
    id: string
    actorId: string | null
    actorName: string | null
    action: string
    target: string | null
    targetName: string | null
    detail: string | null
    createdAt: string
  }>
}
interface AdminUserRow {
  id: string
  name: string
  email: string
  role: AdminRoleValue
  createdAt: string
  isEnvAdmin: boolean
  stats: { readings: number; claims: number; profiles: number; savedCharts: number }
  canChangeRole: boolean
  roleOptions: AdminRoleValue[]
  protectReason: string
}
interface UsersPayload {
  total: number
  page: number
  pageSize: number
  pageCount: number
  items: AdminUserRow[]
  roleCounts: Record<AdminRoleValue, number>
  canManageRoles: boolean
  actor: { id: string; role: AdminRoleValue }
}

interface AgentHarnessRecent {
  id: string
  at: number
  mode: 'local' | 'mastra'
  model: string | null
  durationMs: number
  attempts: Array<{ model: string; status: string; durationMs: number }>
  toolCalls: string[]
  tokens: number | null
}
interface AgentHarnessMetrics {
  total: number
  successRate: number
  fallbackRuns: number
  degradedRuns: number
  avgDurationMs: number
  p95DurationMs: number
  toolErrors: number
  tokensUsed: number
  byMode: { local: number; mastra: number }
  toolUsage: Record<string, number>
  models: Record<
    string,
    { attempts: number; successes: number; failures: number; timeouts: number; empties: number; avgDurationMs: number }
  >
  recent: AgentHarnessRecent[]
  modelPlan?: string[]
  tools?: string[]
  maxSteps?: number
  version?: string
}
interface AgentHarnessPayload {
  available: boolean
  reason?: string
  metrics?: AgentHarnessMetrics
}

const { data: overviewRes, error: overviewError, refresh: refreshOverview } = await useFetch<{ ok: boolean; data: OverviewPayload }>('/api/admin/overview')
const { data: harnessRes, refresh: refreshHarness } = await useFetch<{ ok: boolean; data: AgentHarnessPayload }>(
  '/api/admin/agent-harness',
)

const searchInput = ref('')
const userQuery = reactive({ q: '', role: 'all', page: 1, pageSize: 10 })
const { data: usersRes, error: usersError, refresh: refreshUsers, pending: usersPending } = await useFetch<{
  ok: boolean
  data: UsersPayload
}>('/api/admin/users', { query: userQuery })

const overview = computed(() => overviewRes.value?.data ?? null)
const harnessPayload = computed(() => harnessRes.value?.data ?? null)
const harness = computed<AgentHarnessMetrics | null>(() => harnessPayload.value?.metrics ?? null)
const harnessModels = computed(() =>
  Object.entries(harness.value?.models ?? {}).sort((a, b) => b[1].attempts - a[1].attempts),
)
const harnessRecent = computed(() => (harness.value?.recent ?? []).slice(0, 5))
const attemptStatusLabel: Record<string, string> = { success: '成功', timeout: '超时', error: '异常', empty: '空返回' }

function formatMs(value: number | undefined | null): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—'
  if (value < 1000) return `${Math.round(value)} ms`
  return `${(value / 1000).toFixed(1)} s`
}

function harnessPercent(value: number | undefined): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '0%'
  return `${Math.round(value * 1000) / 10}%`
}
const usersPayload = computed(() => usersRes.value?.data ?? null)
const users = computed(() => usersPayload.value?.items ?? [])
const userTotal = computed(() => usersPayload.value?.total ?? 0)
const pageCount = computed(() => usersPayload.value?.pageCount ?? 1)
const usersStatusCode = computed(() => {
  const err = usersError.value as { statusCode?: number; status?: number } | null
  return err?.statusCode ?? err?.status ?? 0
})

const statusCode = computed(() => {
  const err = overviewError.value as { statusCode?: number; status?: number } | null
  return err?.statusCode ?? err?.status ?? 0
})

const roleLabel: Record<string, string> = { user: '普通用户', operator: '运营', admin: '管理员', owner: '站长' }
const roleTagClass: Record<string, string> = { user: '', operator: 'tag-jade', admin: 'tag-gold', owner: 'tag-gold' }
const roleFilters: Array<{ value: 'all' | AdminRoleValue; label: string }> = [
  { value: 'all', label: '全部用户' },
  { value: 'user', label: '普通用户' },
  { value: 'operator', label: '运营' },
  { value: 'admin', label: '管理员' },
  { value: 'owner', label: '站长' },
]
const levelLabel: Record<string, string> = { block: '拦截', review: '需复核', warn: '提醒' }
const auditActionLabel: Record<string, string> = { 'admin.user.role': '调整用户角色' }
const domainText: Record<string, string> = {
  career: '前程',
  love: '感情',
  study: '学业',
  health: '身心',
  wealth: '钱财',
  family: '家人',
  general: '整体',
}

function roleCount(role: 'all' | AdminRoleValue): number {
  const counts = usersPayload.value?.roleCounts
  if (!counts) return 0
  if (role === 'all') return counts.user + counts.operator + counts.admin + counts.owner
  return counts[role] ?? 0
}

function applySearch() {
  userQuery.q = searchInput.value.trim()
  userQuery.page = 1
}

function resetFilters() {
  searchInput.value = ''
  userQuery.q = ''
  userQuery.role = 'all'
  userQuery.page = 1
}

function setRoleFilter(role: 'all' | AdminRoleValue) {
  userQuery.role = role
  userQuery.page = 1
}

function goPage(next: number) {
  userQuery.page = Math.min(Math.max(1, next), pageCount.value)
}

/* 角色调整 */
const roleDrafts = reactive<Record<string, AdminRoleValue | ''>>({})
const savingId = ref('')
const actionMessage = ref('')
const actionError = ref('')

watch(
  users,
  (list) => {
    for (const row of list) {
      const current = roleDrafts[row.id]
      if (!current || !row.roleOptions.includes(current as AdminRoleValue)) {
        roleDrafts[row.id] = row.roleOptions[0] ?? ''
      }
    }
  },
  { immediate: true },
)

async function saveRole(row: AdminUserRow) {
  const next = roleDrafts[row.id]
  if (!next) return
  const nextLabel = roleLabel[next] ?? next
  if (!window.confirm(`确定把「${row.name}」从「${roleLabel[row.role] ?? row.role}」调整为「${nextLabel}」？调整会立即生效并写入审计日志。`)) return
  actionMessage.value = ''
  actionError.value = ''
  savingId.value = row.id
  try {
    await $fetch(`/api/admin/users/${row.id}`, { method: 'PATCH', body: { role: next } })
    actionMessage.value = `已将「${row.name}」调整为${nextLabel}，并写入审计日志。`
    await Promise.all([refreshUsers(), refreshOverview()])
  } catch (error) {
    actionError.value = errorMessage(error, '角色调整失败，请稍后再试')
  } finally {
    savingId.value = ''
  }
}
</script>

<template>
  <div class="container">
    <div class="page-head">
      <p class="breadcrumb"><NuxtLink to="/">首页</NuxtLink><span>/</span><span>运营后台</span></p>
      <div class="page-head-row">
        <div>
          <h1 class="page-title">运营后台</h1>
          <p class="page-desc">
            查看用量、安全命中与内容资产，并管理用户角色。后台始终不展示问事原文与出生信息；角色调整会写入审计日志，站长与受保护账号不可在此改动。
          </p>
        </div>
        <div class="tag tag-gold">noindex · 仅内部角色</div>
      </div>
    </div>

    <div v-if="overviewError || !overview" class="empty-state" style="margin-bottom: 60px">
      <strong>{{ statusCode === 401 ? '需要先登录管理员账号' : statusCode === 403 ? '当前账号没有后台权限' : '后台数据暂时无法读取' }}</strong>
      <p v-if="statusCode === 401">请使用已登录的管理员账号访问。</p>
      <p v-else-if="statusCode === 403">普通账号不可见；如需授权，请由管理员在后台调整或由服务器执行角色提升脚本。</p>
      <div style="margin-top: 16px">
        <NuxtLink v-if="statusCode === 401" to="/login?redirect=/admin" class="btn btn-primary">去登录</NuxtLink>
        <NuxtLink v-else to="/" class="btn btn-outline">返回首页</NuxtLink>
      </div>
    </div>

    <template v-else>
      <section class="stat-grid" style="margin-bottom: 22px">
        <div class="stat-card">
          <span class="stat-label">注册用户</span>
          <strong class="stat-value">{{ overview.counts.users }}</strong>
          <span class="stat-note">管理员与运营可在下方管理</span>
        </div>
        <div class="stat-card">
          <span class="stat-label">问事报告</span>
          <strong class="stat-value">{{ overview.counts.readings }}</strong>
          <span class="stat-note">正文加密入库</span>
        </div>
        <div class="stat-card">
          <span class="stat-label">应验断言</span>
          <strong class="stat-value">{{ overview.counts.claims }}</strong>
          <span class="stat-note">提交报告时自动登记</span>
        </div>
        <div class="stat-card">
          <span class="stat-label">报告投票</span>
          <strong class="stat-value">{{ overview.counts.votes }}</strong>
          <span class="stat-note">用于三师榜单 ELO</span>
        </div>
        <div class="stat-card">
          <span class="stat-label">安全拦截事件</span>
          <strong class="stat-value">{{ overview.counts.safety }}</strong>
          <span class="stat-note">仅记录等级与哈希</span>
        </div>
        <div class="stat-card">
          <span class="stat-label">模型调用</span>
          <strong class="stat-value">{{ overview.usage.total }}</strong>
          <span class="stat-note">Token {{ formatNumber(overview.usage.tokensIn) }} 入 / {{ formatNumber(overview.usage.tokensOut) }} 出</span>
        </div>
        <div class="stat-card">
          <span class="stat-label">已存档案 / 盘面</span>
          <strong class="stat-value">{{ overview.counts.profiles }} / {{ overview.counts.savedCharts }}</strong>
          <span class="stat-note">敏感字段 AES 加密</span>
        </div>
        <div class="stat-card">
          <span class="stat-label">文章 / 古籍章节</span>
          <strong class="stat-value">{{ overview.counts.articles }} / {{ overview.corpus.chapters }}</strong>
          <span class="stat-note">{{ overview.corpus.books }} 部古籍 · {{ formatNumber(overview.corpus.chars) }} 字</span>
        </div>
      </section>

      <!-- Agent harness 观测 -->
      <section class="card card-pad agent-harness" style="margin-bottom: 26px">
        <div class="agent-harness-head">
          <div>
            <p class="eyebrow">Agent harness · 运行观测</p>
            <h2>会诊链路是否稳，一眼看清</h2>
            <p class="form-hint">
              记录模型回退、单次超时、工具调用与本地降级情况。进程重启后计量自动清零，不保存问题原文与用户身份。
            </p>
          </div>
          <div class="agent-harness-actions">
            <span v-if="harness?.version" class="tag">v{{ harness.version }}</span>
            <button type="button" class="btn btn-outline btn-sm" @click="refreshHarness()">刷新观测</button>
          </div>
        </div>

        <div v-if="!harnessPayload || !harnessPayload.available" class="agent-harness-offline">
          <strong>观测暂不可用</strong>
          <p>{{ harnessPayload?.reason || '尚在读取 Agent 服务，请稍后刷新。' }}</p>
        </div>
        <template v-else-if="harness">
          <div class="agent-harness-grid">
            <div class="agent-harness-metric">
              <span>会诊总量</span>
              <strong>{{ harness.total }}</strong>
              <small>模型 {{ harness.byMode.mastra }} · 本地 {{ harness.byMode.local }}</small>
            </div>
            <div class="agent-harness-metric">
              <span>有效返回率</span>
              <strong>{{ harnessPercent(harness.successRate) }}</strong>
              <small>含回退后成功，不含全链路降级</small>
            </div>
            <div class="agent-harness-metric">
              <span>回退 / 降级</span>
              <strong>{{ harness.fallbackRuns }} / {{ harness.degradedRuns }}</strong>
              <small>{{ harness.degradedRuns ? '存在全链路失败' : '无全链路降级' }}</small>
            </div>
            <div class="agent-harness-metric">
              <span>平均 / P95 耗时</span>
              <strong>{{ formatMs(harness.avgDurationMs) }}</strong>
              <small>P95 {{ formatMs(harness.p95DurationMs) }}</small>
            </div>
            <div class="agent-harness-metric">
              <span>工具调用</span>
              <strong>{{ Object.values(harness.toolUsage).reduce((sum, n) => sum + n, 0) }}</strong>
              <small>工具异常 {{ harness.toolErrors }} · Token {{ formatNumber(harness.tokensUsed) }}</small>
            </div>
            <div class="agent-harness-metric">
              <span>链路配置</span>
              <strong>{{ harness.modelPlan?.length ?? 0 }} 模型 · {{ harness.tools?.length ?? 0 }} 工具</strong>
              <small>单轮最多 {{ harness.maxSteps ?? 0 }} 步工具调用</small>
            </div>
          </div>

          <div class="agent-harness-columns">
            <div>
              <h3 class="agent-harness-subtitle">模型尝试</h3>
              <div v-if="harnessModels.length" class="agent-harness-model-list">
                <div v-for="[model, stat] in harnessModels" :key="model" class="agent-harness-model-row">
                  <div class="agent-harness-model-name">
                    <strong>{{ model }}</strong>
                    <small>{{ stat.attempts }} 次尝试 · 平均 {{ formatMs(stat.avgDurationMs) }}</small>
                  </div>
                  <div class="agent-harness-model-counts">
                    <span class="is-ok">成功 {{ stat.successes }}</span>
                    <span :class="stat.timeouts ? 'is-warn' : ''">超时 {{ stat.timeouts }}</span>
                    <span :class="stat.failures ? 'is-bad' : ''">异常 {{ stat.failures }}</span>
                    <span>空 {{ stat.empties }}</span>
                  </div>
                </div>
              </div>
              <p v-else class="form-hint">还没有模型尝试记录。当前可能是本地规则模式，或尚未有会诊请求。</p>
            </div>
            <div>
              <h3 class="agent-harness-subtitle">最近 5 次会诊</h3>
              <div v-if="harnessRecent.length" class="agent-harness-recent">
                <div v-for="run in harnessRecent" :key="run.id" class="agent-harness-run">
                  <div class="agent-harness-run-main">
                    <span class="tag" :class="run.mode === 'mastra' ? 'tag-jade' : ''">
                      {{ run.mode === 'mastra' ? '模型' : '本地' }}
                    </span>
                    <strong>{{ run.model || '本地规则' }}</strong>
                    <small>{{ formatMs(run.durationMs) }}</small>
                  </div>
                  <div class="agent-harness-run-sub">
                    <span>{{ formatDateTime(new Date(run.at).toISOString()) }}</span>
                    <span v-if="run.attempts.length">
                      尝试：{{ run.attempts.map((a) => `${a.model}·${attemptStatusLabel[a.status] ?? a.status}`).join(' → ') }}
                    </span>
                    <span v-if="run.toolCalls.length">工具：{{ run.toolCalls.join('、') }}</span>
                    <span v-if="run.tokens !== null">Token {{ run.tokens }}</span>
                  </div>
                </div>
              </div>
              <p v-else class="form-hint">尚无会诊记录。发出一次问事请求后，这里会出现链路摘要。</p>
            </div>
          </div>
        </template>
      </section>

      <!-- 用户管理 -->
      <section class="card card-pad" style="margin-bottom: 26px">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 14px; margin-bottom: 16px; flex-wrap: wrap">
          <div>
            <p class="eyebrow">用户</p>
            <h2 style="font-family: var(--font-serif); font-size: 26px; letter-spacing: 0.04em; margin-top: 4px">
              用户与角色管理
            </h2>
            <p class="form-hint" style="margin-top: 6px">
              可按昵称或邮箱查找，查看每位用户的报告、断言、档案与盘面数量。修改角色前会二次确认。
            </p>
          </div>
          <span class="tag" :class="usersPayload?.canManageRoles ? 'tag-gold' : ''">
            {{ usersPayload?.canManageRoles ? '可调整角色' : '当前角色仅可查看' }}
          </span>
        </div>

        <div class="admin-toolbar">
          <form class="admin-search" @submit.prevent="applySearch">
            <input
              v-model="searchInput"
              class="input"
              type="search"
              maxlength="60"
              placeholder="搜索昵称或邮箱"
              aria-label="搜索用户昵称或邮箱"
            />
            <button type="submit" class="btn btn-outline btn-sm">搜索</button>
            <button
              v-if="userQuery.q || userQuery.role !== 'all'"
              type="button"
              class="btn btn-outline btn-sm"
              @click="resetFilters"
            >
              清空
            </button>
          </form>
          <div class="admin-filter-chips" role="group" aria-label="按角色筛选">
            <button
              v-for="item in roleFilters"
              :key="item.value"
              type="button"
              class="chip-btn"
              :class="{ active: userQuery.role === item.value }"
              @click="setRoleFilter(item.value)"
            >
              {{ item.label }} <span>{{ roleCount(item.value) }}</span>
            </button>
          </div>
        </div>

        <div v-if="actionMessage" class="status-message success" style="margin-bottom: 14px">{{ actionMessage }}</div>
        <div v-if="actionError" class="status-message error" style="margin-bottom: 14px">{{ actionError }}</div>

        <div v-if="usersError" style="padding: 12px 0">
          <p class="form-hint">
            {{ usersStatusCode === 403 ? '当前账号无法读取用户列表。' : '用户列表暂时无法读取，请稍后刷新。' }}
          </p>
        </div>

        <div v-else-if="users.length" class="table-wrap" style="border: none; opacity: usersPending ? 0.65 : 1">
          <table class="data-table admin-users-table">
            <thead>
              <tr>
                <th>用户</th>
                <th>角色</th>
                <th>调整角色</th>
                <th>注册时间</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in users" :key="row.id">
                <td>
                  <strong>{{ row.name }}</strong>
                  <div class="admin-user-email">{{ row.email }}</div>
                  <div class="admin-user-meta">
                    <span>报告 {{ row.stats.readings }}</span>
                    <span>断言 {{ row.stats.claims }}</span>
                    <span>档案 {{ row.stats.profiles }}</span>
                    <span>盘面 {{ row.stats.savedCharts }}</span>
                  </div>
                </td>
                <td>
                  <span class="tag" :class="roleTagClass[row.role] ?? ''">{{ roleLabel[row.role] ?? row.role }}</span>
                  <div v-if="row.isEnvAdmin" class="form-hint" style="margin-top: 4px">环境变量管理员</div>
                </td>
                <td>
                  <div v-if="row.canChangeRole" class="admin-role-actions">
                    <select
                      v-model="roleDrafts[row.id]"
                      class="select"
                      :disabled="savingId === row.id"
                      :aria-label="`调整 ${row.name} 的角色`"
                    >
                      <option v-for="option in row.roleOptions" :key="option" :value="option">
                        {{ roleLabel[option] ?? option }}
                      </option>
                    </select>
                    <button
                      type="button"
                      class="btn btn-outline btn-sm"
                      :disabled="savingId === row.id || !roleDrafts[row.id]"
                      @click="saveRole(row)"
                    >
                      {{ savingId === row.id ? '保存中…' : '确认' }}
                    </button>
                  </div>
                  <span v-else class="form-hint">{{ row.protectReason || '不可调整' }}</span>
                </td>
                <td>{{ formatDateTime(row.createdAt) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-else-if="!usersPending" class="form-hint" style="padding: 10px 0">
          没有符合条件的用户。可尝试清空搜索或切换角色筛选。
        </p>

        <div v-if="userTotal > 0" class="admin-pager">
          <span class="form-hint">共 {{ userTotal }} 人 · 第 {{ usersPayload?.page ?? 1 }} / {{ pageCount }} 页</span>
          <div style="display: flex; gap: 8px">
            <button
              type="button"
              class="btn btn-outline btn-sm"
              :disabled="(usersPayload?.page ?? 1) <= 1 || usersPending"
              @click="goPage((usersPayload?.page ?? 1) - 1)"
            >
              上一页
            </button>
            <button
              type="button"
              class="btn btn-outline btn-sm"
              :disabled="(usersPayload?.page ?? 1) >= pageCount || usersPending"
              @click="goPage((usersPayload?.page ?? 1) + 1)"
            >
              下一页
            </button>
          </div>
        </div>
      </section>

      <div class="two-column" style="margin-bottom: 26px; align-items: start">
        <section class="card card-pad">
          <p class="eyebrow">最近报告</p>
          <h2 style="font-family: var(--font-serif); font-size: 22px; letter-spacing: 0.04em; margin: 4px 0 14px">最近 12 条问事（不含原文）</h2>
          <div v-if="overview.recentReadings.length" class="table-wrap" style="border: none">
            <table class="data-table">
              <thead>
                <tr><th>报告编号</th><th>领域</th><th>引擎</th><th>时间</th></tr>
              </thead>
              <tbody>
                <tr v-for="row in overview.recentReadings" :key="row.id">
                  <td><code>{{ row.id.slice(0, 12) }}</code></td>
                  <td>{{ domainText[row.domain] ?? row.domain }}</td>
                  <td><span class="tag" :class="row.engine === 'agent' ? 'tag-jade' : ''">{{ row.engine === 'agent' ? 'Agent' : '本地规则' }}</span></td>
                  <td>{{ formatDateTime(row.createdAt) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p v-else class="form-hint">暂无问事记录。</p>
        </section>

        <section class="card card-pad">
          <p class="eyebrow">安全网关</p>
          <h2 style="font-family: var(--font-serif); font-size: 22px; letter-spacing: 0.04em; margin: 4px 0 14px">最近命中事件</h2>
          <div v-if="overview.safetyEvents.length" class="list-stack">
            <div v-for="row in overview.safetyEvents" :key="row.id" class="list-row">
              <div class="list-row-main">
                <div class="list-row-title">
                  <span class="tag tag-bad">{{ levelLabel[row.level] ?? row.level }}</span>
                  <span style="margin-left: 8px">{{ row.category }}</span>
                </div>
                <div class="list-row-sub">{{ formatDateTime(row.createdAt) }}</div>
              </div>
            </div>
          </div>
          <p v-else class="form-hint">暂无安全命中事件。</p>
          <p class="form-hint" style="margin-top: 12px">按隐私设计，此表不保存问题原文与用户身份，只存哈希与分类，用于统计高风险请求趋势。</p>
        </section>
      </div>

      <section class="card card-pad" style="margin-bottom: 56px">
        <p class="eyebrow">审计</p>
        <h2 style="font-family: var(--font-serif); font-size: 22px; letter-spacing: 0.04em; margin: 4px 0 14px">最近 20 条操作日志</h2>
        <div v-if="overview.auditLogs.length" class="table-wrap" style="border: none">
          <table class="data-table">
            <thead>
              <tr><th>动作</th><th>操作人</th><th>对象</th><th>详情</th><th>时间</th></tr>
            </thead>
            <tbody>
              <tr v-for="row in overview.auditLogs" :key="row.id">
                <td>
                  <strong>{{ auditActionLabel[row.action] ?? row.action }}</strong>
                  <div v-if="auditActionLabel[row.action]" class="admin-user-email">{{ row.action }}</div>
                </td>
                <td>{{ row.actorName || (row.actorId ? row.actorId.slice(0, 8) : '系统') }}</td>
                <td>{{ row.targetName || row.target || '—' }}</td>
                <td>{{ row.detail || '—' }}</td>
                <td>{{ formatDateTime(row.createdAt) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-else class="form-hint">暂无审计日志。角色调整等后台操作会自动写入此处。</p>
      </section>
    </template>
  </div>
</template>
