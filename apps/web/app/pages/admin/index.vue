<script setup lang="ts">
useHead({
  title: '运营后台',
  meta: [{ name: 'robots', content: 'noindex, nofollow' }],
})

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
  auditLogs: Array<{ id: string; action: string; target: string | null; detail: string | null; createdAt: string }>
}
interface AdminUserRow {
  id: string
  name: string
  email: string
  role: string
  createdAt: string
}

const { data: overviewRes, error: overviewError } = await useFetch<{ ok: boolean; data: OverviewPayload }>('/api/admin/overview')
const { data: usersRes } = await useFetch<{ ok: boolean; data: { total: number; items: AdminUserRow[] } }>('/api/admin/users')

const overview = computed(() => overviewRes.value?.data ?? null)
const users = computed(() => usersRes.value?.data.items ?? [])
const userTotal = computed(() => usersRes.value?.data.total ?? 0)
const statusCode = computed(() => {
  const err = overviewError.value as { statusCode?: number; status?: number } | null
  return err?.statusCode ?? err?.status ?? 0
})

const roleLabel: Record<string, string> = { user: '普通用户', operator: '运营', admin: '管理员', owner: '站长' }
const levelLabel: Record<string, string> = { block: '拦截', review: '需复核', warn: '提醒' }
const domainText: Record<string, string> = {
  career: '前程',
  love: '感情',
  study: '学业',
  health: '身心',
  wealth: '钱财',
  family: '家人',
  general: '整体',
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
            只读运营看板：观察用量、安全网关命中与内容资产，不展示问事原文与出生信息。管理员角色通过命令行脚本提升，后台不提供直接改权。
          </p>
        </div>
        <div class="tag tag-gold">noindex · 仅管理员</div>
      </div>
    </div>

    <div v-if="overviewError || !overview" class="empty-state" style="margin-bottom: 60px">
      <strong>{{ statusCode === 401 ? '需要先登录管理员账号' : statusCode === 403 ? '当前账号没有后台权限' : '后台数据暂时无法读取' }}</strong>
      <p v-if="statusCode === 401">请使用已登录的管理员账号访问。</p>
      <p v-else-if="statusCode === 403">普通账号不可见；如需授权，请由管理员在服务器执行角色提升脚本。</p>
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
          <span class="stat-note">其中管理员与运营见下表</span>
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

      <section class="card card-pad" style="margin-bottom: 26px">
        <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 14px; flex-wrap: wrap">
          <div>
            <p class="eyebrow">用户</p>
            <h2 style="font-family: var(--font-serif); font-size: 22px; letter-spacing: 0.04em; margin-top: 4px">最近注册用户（共 {{ userTotal }} 人）</h2>
          </div>
          <span class="form-hint">角色变更请使用 packages/db/scripts/promote-admin.ts</span>
        </div>
        <div v-if="users.length" class="table-wrap" style="border: none">
          <table class="data-table">
            <thead>
              <tr><th>昵称</th><th>邮箱</th><th>角色</th><th>注册时间</th></tr>
            </thead>
            <tbody>
              <tr v-for="row in users" :key="row.id">
                <td><strong>{{ row.name }}</strong></td>
                <td>{{ row.email }}</td>
                <td>
                  <span class="tag" :class="row.role === 'user' ? '' : 'tag-gold'">{{ roleLabel[row.role] ?? row.role }}</span>
                </td>
                <td>{{ formatDateTime(row.createdAt) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-else class="form-hint">暂无用户。</p>
      </section>

      <section class="card card-pad" style="margin-bottom: 56px">
        <p class="eyebrow">审计</p>
        <h2 style="font-family: var(--font-serif); font-size: 22px; letter-spacing: 0.04em; margin: 4px 0 14px">最近 20 条操作日志</h2>
        <div v-if="overview.auditLogs.length" class="table-wrap" style="border: none">
          <table class="data-table">
            <thead>
              <tr><th>动作</th><th>对象</th><th>详情</th><th>时间</th></tr>
            </thead>
            <tbody>
              <tr v-for="row in overview.auditLogs" :key="row.id">
                <td><code>{{ row.action }}</code></td>
                <td>{{ row.target || '—' }}</td>
                <td>{{ row.detail || '—' }}</td>
                <td>{{ formatDateTime(row.createdAt) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-else class="form-hint">暂无审计日志。后台当前为只读看板，管理操作会逐步接入审计记录。</p>
      </section>
    </template>
  </div>
</template>