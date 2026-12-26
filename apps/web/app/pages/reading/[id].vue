<script setup lang="ts">
import { citationBookMap, citationHref } from '~/utils/citation'

interface ChartFactView {
  kind: string
  title: string
  summary: string
  fields: Record<string, string | number | string[]>
}

interface SectionView {
  key: string
  title: string
  lines: string[]
}

interface CitationView {
  book: string
  loc?: string
  text: string
  origin: string
  verification: string
}

interface AnswerView {
  id: string
  masterId: string
  mode: string
  text: string
  sections: SectionView[]
  facts: ChartFactView[]
  citations: CitationView[]
  notice?: string
  fallbackReason?: string
}

interface ClaimView {
  id: string
  readingId: string
  masterId: string
  text: string
  dueAt: string
  createdAt: string
  status: 'pending' | 'hit' | 'miss' | 'unknown'
  resolvedAt: string | null
}

interface DetailView {
  id: string
  question: string
  domain: string
  createdAt: string
  askedGanzhi?: {
    pillars: { year: string; month: string; day: string; hour: string }
    dayGan: string
    dayWuxing: string
  } | null
  match: {
    id: string
    request: {
      question: string
      domain: string
      askedAt: number
      birth?: { date: string; time: string; gender?: string; longitude?: number }
    }
    masterIds: string[]
    answers: AnswerView[]
  }
  claims: ClaimView[]
  vote: { choice: 'a' | 'b' | 'draw' | null; counts: { a: number; b: number; draw: number } }
  owner: boolean
  canShare: boolean
  share: { token: string; path: string } | null
}

const route = useRoute()
const id = String(route.params.id ?? '')
const { data: res, error, refresh } = await useFetch<{ ok: boolean; data: DetailView }>(`/api/readings/${id}`, {
  key: `reading-${id}`,
})
const detail = computed(() => res.value?.data ?? null)
const { data: libraryBooks } = await useFetch<{ ok: boolean; data: { books: Array<{ id: string; title: string }> } }>('/api/library/books')
const citationBookIds = computed(() => citationBookMap(libraryBooks.value?.data.books ?? []))

// 两师改为页签切换：一次只展开一位先生，字号和行距才能真正放大
const activeMasterIndex = ref(0)
const activeAnswer = computed(() => detail.value?.match.answers[activeMasterIndex.value] ?? null)
const activeSections = computed(() => {
  const answer = activeAnswer.value
  const pick = (key: string) => answer?.sections.find((section) => section.key === key) ?? null
  return {
    duan: pick('duan'),
    pan: pick('pan'),
    ju: pick('ju'),
    yan: pick('yan'),
    xing: pick('xing'),
  }
})
watch(() => detail.value?.id, () => {
  activeMasterIndex.value = 0
})

useHead({
  title: computed(() => (detail.value ? `${detail.value.question.slice(0, 24)} · 问事报告` : '问事报告')),
  meta: computed(() => [
    { name: 'robots', content: 'noindex' },
    ...(detail.value ? [{ name: 'description', content: `${domainLabel(detail.value.domain)}问事报告：盘面事实、两师会诊、古籍引文与应验簿。` }] : []),
  ]),
})

const notice = computed(() => detail.value?.match.answers.find((a) => a.notice)?.notice ?? '')
const uniqueFacts = computed(() => {
  const map = new Map<string, ChartFactView>()
  for (const answer of detail.value?.match.answers ?? []) {
    for (const fact of answer.facts) if (!map.has(fact.kind)) map.set(fact.kind, fact)
  }
  return [...map.values()]
})

const allCitations = computed(() => {
  const seen = new Set<string>()
  const list: Array<CitationView & { masterId: string }> = []
  for (const answer of detail.value?.match.answers ?? []) {
    for (const citation of answer.citations) {
      const key = `${citation.book}|${citation.loc ?? ''}|${citation.text}`
      if (seen.has(key)) continue
      seen.add(key)
      list.push({ ...citation, masterId: answer.masterId })
    }
  }
  return list
})

const tocItems = computed(() => {
  const items: Array<{ id: string; label: string }> = []
  if (uniqueFacts.value.length) items.push({ id: 'facts', label: '盘面速览' })
  items.push({ id: 'masters', label: '两师会诊' })
  if (allCitations.value.length) items.push({ id: 'citations', label: '古籍引文' })
  items.push({ id: 'claims', label: '可验证断言' })
  items.push({ id: 'vote', label: '投票' })
  return items
})

const activeToc = ref('')
let tocObserver: IntersectionObserver | null = null

function setupTocObserver() {
  tocObserver?.disconnect()
  const sections = tocItems.value
    .map((item) => document.getElementById(item.id))
    .filter((el): el is HTMLElement => Boolean(el))
  if (!sections.length) return
  activeToc.value = sections[0]!.id
  tocObserver = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
      if (visible[0]?.target.id) activeToc.value = visible[0].target.id
    },
    { rootMargin: '-32% 0px -55% 0px', threshold: 0 },
  )
  sections.forEach((section) => tocObserver!.observe(section))
}

onMounted(() => nextTick(setupTocObserver))
watch(tocItems, () => nextTick(setupTocObserver), { deep: true })
onBeforeUnmount(() => tocObserver?.disconnect())

const copied = ref(false)
const sharing = ref(false)
const shareError = ref('')
const requestOrigin = useRequestURL().origin
const shareUrl = computed(() => (detail.value?.share?.path ? new URL(detail.value.share.path, requestOrigin).href : ''))

function selectShareInput(event: Event) {
  const input = event.target as HTMLInputElement | null
  input?.select()
}
async function copyShareLink() {
  if (!detail.value || sharing.value) return
  sharing.value = true
  shareError.value = ''
  try {
    let path = detail.value.share?.path
    if (!path) {
      const payload = await $fetch<{ ok: boolean; data: { token: string; path: string } }>(`/api/readings/${id}/share`, {
        method: 'POST',
      })
      detail.value.share = { token: payload.data.token, path: payload.data.path }
      path = payload.data.path
    }
    const url = new URL(path, window.location.origin).href
    try {
      await navigator.clipboard.writeText(url)
      copied.value = true
      setTimeout(() => (copied.value = false), 1800)
    } catch {
      window.prompt('请复制这份只读分享链接', url)
    }
  } catch (error) {
    shareError.value = errorMessage(error, '生成分享链接失败，请稍后再试')
  } finally {
    sharing.value = false
  }
}

async function revokeShare() {
  if (!detail.value || sharing.value) return
  sharing.value = true
  shareError.value = ''
  try {
    await $fetch(`/api/readings/${id}/share`, { method: 'DELETE' })
    detail.value.share = null
    copied.value = false
  } catch (error) {
    shareError.value = errorMessage(error, '停止分享失败，请稍后再试')
  } finally {
    sharing.value = false
  }
}

function printReport() {
  window.print()
}

const updatingClaim = ref<string | null>(null)
const claimError = ref('')
async function updateClaim(claim: ClaimView, status: ClaimView['status']) {
  if (updatingClaim.value || claim.status === status) return
  updatingClaim.value = claim.id
  claimError.value = ''
  try {
    await $fetch(`/api/ledger/${claim.id}`, { method: 'PATCH', body: { status } })
    claim.status = status
    claim.resolvedAt = status === 'pending' ? null : new Date().toISOString()
  } catch (error) {
    claimError.value = errorMessage(error, '回填失败，请稍后再试')
  } finally {
    updatingClaim.value = null
  }
}

const voting = ref(false)
const voteError = ref('')
async function vote(choice: 'a' | 'b' | 'draw') {
  if (voting.value || !detail.value) return
  voting.value = true
  voteError.value = ''
  try {
    await $fetch(`/api/readings/${id}/vote`, { method: 'POST', body: { choice } })
    await refresh()
  } catch (error) {
    voteError.value = errorMessage(error, '投票失败，请稍后再试')
  } finally {
    voting.value = false
  }
}

const agentLoading = ref(false)
const agentError = ref('')
const agentResult = ref<{
  mode?: 'local' | 'mastra'
  engine?: string
  model?: string | null
  agentNote?: string | null
  passages?: Array<{ book: string; loc: string; text: string }>
  harness?: {
    traceId: string
    durationMs: number
    configuredModels?: string[]
    attempts: Array<{ model: string; status: string; durationMs: number }>
    fallbackUsed: boolean
    degraded: boolean
    toolCalls: string[]
    toolErrors: number
    steps: number
    tokens: number | null
  }
} | null>(null)

function agentNotePoints(note: string): string[] {
  return formatAgentNote(note)
    .split(/\n+/)
    .map((line) =>
      line
        .replace(/^\s*(?:\d+[.、)]|[一二三四五六七八九十]+[、.])\s*/, '')
        .replace(/^\s*[·•]\s*/, '')
        .trim(),
    )
    .filter(Boolean)
    .slice(0, 6)
}

const agentPoints = computed(() => agentNotePoints(agentResult.value?.agentNote ?? ''))
const agentModelLabel = computed(() => {
  const model = agentResult.value?.model ?? ''
  const parts = model.split('/')
  return parts[parts.length - 1] || model
})
const agentSeconds = computed(() => {
  const duration = agentResult.value?.harness?.durationMs ?? 0
  return (duration / 1000).toFixed(1)
})

function harnessSummary(harness: NonNullable<NonNullable<typeof agentResult.value>['harness']>): string {
  if (!harness.attempts.length && !harness.configuredModels?.length) return '本地规则直接生成（未配置会诊模型）'
  const parts = [`整理用时 ${(harness.durationMs / 1000).toFixed(1)}s`, `尝试 ${harness.attempts.length} 次`]
  if (harness.fallbackUsed) parts.push('已回退备用')
  if (harness.toolCalls.length) parts.push(`工具调用 ${harness.toolCalls.length}`)
  if (harness.toolErrors) parts.push(`工具异常 ${harness.toolErrors}`)
  if (harness.degraded) parts.push('已降级本地规则')
  if (typeof harness.tokens === 'number') parts.push(`Token ${harness.tokens}`)
  return parts.join(' · ')
}

async function runAgent() {
  if (!detail.value || agentLoading.value) return
  agentLoading.value = true
  agentError.value = ''
  try {
    const payload = await $fetch<{ ok: boolean; data: typeof agentResult.value }>('/api/consult', {
      method: 'POST',
      body: {
        question: detail.value.question,
        domain: detail.value.domain,
        ...(detail.value.match.request.birth ? { birth: detail.value.match.request.birth } : {}),
      },
    })
    agentResult.value = payload.data ?? null
  } catch (error) {
    agentError.value = errorMessage(error, 'AI 会诊服务暂不可用，当前报告仍可正常阅读')
  } finally {
    agentLoading.value = false
  }
}

function sectionLineClass(line: string) {
  return line.startsWith('>') ? 'quote-line' : ''
}

function cleanLine(line: string) {
  return line.replace(/^>\s*/, '').replace(/^- /, '')
}

function formatAgentNote(note: string) {
  return note
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/^\s*[*•-]\s+/gm, '· ')
    .replace(/^\s*#{1,6}\s+/gm, '')
    .trim()
}
</script>

<template>
  <div class="container reading-wrap">
    <div v-if="error || !detail" class="empty-state" style="margin-top: 60px">
      <strong>没有找到这份报告</strong>
      <p>它可能属于另一个账号或设备，也可能链接有误。</p>
      <div style="margin-top: 18px">
        <NuxtLink to="/divine" class="btn btn-primary">重新问一件事</NuxtLink>
      </div>
    </div>

    <template v-else>
      <header class="reading-head">
        <div class="reading-meta-row">
          <span class="tag tag-red">{{ domainLabel(detail.domain) }}</span>
          <span class="tag tag-jade">两师会诊</span>
          <span class="tag">默认引擎 · 本地计算</span>
          <span v-if="detail.owner" class="tag tag-gold">已保存在我的账号</span>
        </div>
        <h1 class="reading-question">{{ detail.question }}</h1>
        <div class="reading-submeta">
          <span>生成于 {{ formatDateTime(detail.createdAt) }}</span>
          <span v-if="detail.askedGanzhi">干支 {{ detail.askedGanzhi.pillars.year }}年 {{ detail.askedGanzhi.pillars.month }}月 {{ detail.askedGanzhi.pillars.day }}日 · {{ detail.askedGanzhi.dayGan }}{{ detail.askedGanzhi.dayWuxing }}日主</span>
          <span>报告编号 {{ detail.id }}</span>
          <span v-if="detail.match.request.birth">已按生辰排盘 · 真太阳时校正</span>
          <span v-else>无生辰 · 按问时起梅花卦</span>
        </div>
        <div class="reading-actions no-print" style="margin-top: 18px">
          <button v-if="detail.canShare" type="button" class="btn btn-outline btn-sm" :disabled="sharing" @click="copyShareLink">
            {{ copied ? '只读链接已复制' : detail.share ? '复制只读链接' : '生成只读分享' }}
          </button>
          <button v-if="detail.canShare && detail.share" type="button" class="btn btn-ghost btn-sm" :disabled="sharing" @click="revokeShare">
            停止分享
          </button>
          <button type="button" class="btn btn-outline btn-sm" @click="printReport">打印 / 存为 PDF</button>
          <NuxtLink to="/divine" class="btn btn-outline btn-sm">再问一件事</NuxtLink>
        </div>
        <div v-if="detail.canShare && detail.share" class="reading-share-row no-print">
          <input
            class="input reading-share-input"
            :value="shareUrl"
            readonly
            aria-label="只读分享链接"
            @focus="selectShareInput"
          />
        </div>
        <p v-if="detail.canShare" class="reading-share-hint no-print">
          只读链接可发给他人查看；出生日期与时刻不会出现在分享页，撤销后旧链接立即失效。
        </p>
        <div v-if="shareError" class="status-message error no-print" style="margin-top: 10px">{{ shareError }}</div>
      </header>

      <nav class="report-toc no-print" aria-label="报告目录">
        <span class="report-toc-label">目录</span>
        <a
          v-for="item in tocItems"
          :key="item.id"
          :href="`#${item.id}`"
          :class="{ active: activeToc === item.id }"
          :aria-current="activeToc === item.id ? 'location' : undefined"
          >{{ item.label }}</a
        >
      </nav>

      <div v-if="notice" class="notice-box" style="margin-top: 24px">
        <div><strong>边界提醒：</strong>{{ notice }}</div>
      </div>

      <!-- 盘面速览 -->
      <section v-if="uniqueFacts.length" id="facts" class="report-section">
        <div class="report-section-head">
          <div>
            <h2 class="report-title">盘面速览</h2>
            <p class="report-sub">先把盘面画出来，不急着看断语；以下均由确定性内核计算，可逐项核对。</p>
          </div>
        </div>
        <ReportFacts :facts="uniqueFacts" />
      </section>

      <!-- 两师会诊 -->
      <section id="masters" class="report-section">
        <div class="report-section-head">
          <div>
            <h2 class="report-title">两师会诊</h2>
            <p class="report-sub">两位不同门派的大师各自解读，保留分歧，不强行合成唯一答案。</p>
          </div>
        </div>

        <div v-if="detail.match.answers.length" class="answer-tabs" role="tablist" aria-label="两师会诊">
          <button
            v-for="(answer, index) in detail.match.answers"
            :key="answer.id"
            type="button"
            role="tab"
            class="answer-tab"
            :class="{ active: activeMasterIndex === index }"
            :aria-selected="activeMasterIndex === index"
            @click="activeMasterIndex = index"
          >
            <span class="master-glyph" :class="masterMeta(answer.masterId).classKey">{{ masterMeta(answer.masterId).glyph }}</span>
            <span class="answer-tab-copy">
              <strong>{{ masterMeta(answer.masterId).name }} <small>{{ index === 0 ? '甲' : '乙' }}</small></strong>
              <em>{{ masterMeta(answer.masterId).school }} · {{ masterMeta(answer.masterId).title }}</em>
            </span>
            <span class="answer-tab-dot" aria-hidden="true"></span>
          </button>
        </div>

        <article v-if="activeAnswer" :key="activeAnswer.id" class="answer-card answer-card-wide" role="tabpanel">
          <div class="answer-card-head">
            <span class="master-glyph" :class="masterMeta(activeAnswer.masterId).classKey">{{ masterMeta(activeAnswer.masterId).glyph }}</span>
            <div>
              <h4>{{ masterMeta(activeAnswer.masterId).name }}</h4>
              <p>{{ masterMeta(activeAnswer.masterId).school }} · {{ masterMeta(activeAnswer.masterId).title }}</p>
            </div>
            <span class="answer-head-hint">本门独立解读</span>
          </div>

          <div class="answer-card-body">
            <div v-if="activeAnswer.fallbackReason" class="notice-box info" style="margin-bottom: 18px; padding: 12px 14px; font-size: 14px">
              {{ activeAnswer.fallbackReason }}
            </div>

            <div class="answer-columns">
              <div class="answer-main">
                <span class="answer-kicker">断语</span>
                <template v-if="activeSections.duan">
                  <template v-for="(line, li) in activeSections.duan.lines" :key="li">
                    <div v-if="sectionLineClass(line)" class="quote-line">{{ cleanLine(line) }}</div>
                    <p v-else class="answer-line" :class="{ 'is-lead': li === 0 }">{{ cleanLine(line) }}</p>
                  </template>
                </template>
              </div>

              <aside class="answer-aside">
                <div v-if="activeSections.xing" class="answer-callout is-jade">
                  <span class="answer-kicker">行动建议</span>
                  <p v-for="(line, li) in activeSections.xing.lines" :key="li">{{ cleanLine(line) }}</p>
                </div>
                <div v-if="activeSections.yan" class="answer-callout">
                  <span class="answer-kicker">可验断言</span>
                  <p v-for="(line, li) in activeSections.yan.lines" :key="li">{{ cleanLine(line) }}</p>
                </div>
              </aside>
            </div>

            <div v-if="activeSections.pan || activeSections.ju" class="answer-details">
              <details v-if="activeSections.pan" class="answer-detail">
                <summary>
                  <span>盘面事实</span>
                  <strong>{{ activeSections.pan.lines.length }} 项</strong>
                  <em>展开核对</em>
                </summary>
                <div class="answer-detail-body answer-fact-lines">
                  <p v-for="(line, li) in activeSections.pan.lines" :key="li">{{ cleanLine(line) }}</p>
                </div>
              </details>
              <details v-if="activeSections.ju" class="answer-detail">
                <summary>
                  <span>所据古籍</span>
                  <strong>{{ activeSections.ju.lines.length }} 则</strong>
                  <em>展开查看</em>
                </summary>
                <div class="answer-detail-body">
                  <div v-for="(line, li) in activeSections.ju.lines" :key="li" class="quote-line">{{ cleanLine(line) }}</div>
                </div>
              </details>
            </div>
          </div>
        </article>
      </section>

      <!-- 引文 -->
      <section v-if="allCitations.length" id="citations" class="report-section">
        <div class="report-section-head">
          <div>
            <h2 class="report-title">古籍引文与核验</h2>
            <p class="report-sub">“已核”表示该句在站内语料中逐字命中。只列本次实际用到的引文，用不到的典籍不标、不凑数。</p>
          </div>
          <NuxtLink to="/library" class="btn btn-outline btn-sm">去典籍阅览室核对 →</NuxtLink>
        </div>
        <div class="citation-list">
          <div v-for="(citation, index) in allCitations" :key="index" class="citation-item">
            <div class="citation-top">
              <div>
                <span class="citation-book">《{{ citation.book }}》</span>
                <span class="citation-loc">{{ citation.loc }}</span>
                <span class="tag" style="margin-left: 8px">{{ masterMeta(citation.masterId).name }}引</span>
              </div>
              <span class="tag" :class="citation.verification === 'verified' ? 'tag-good' : 'tag-warn'">
                {{ citation.verification === 'verified' ? '原文已核' : citation.verification === 'pending' ? '待核' : '未核' }}
              </span>
            </div>
            <p class="citation-text">{{ citation.text }}</p>
            <NuxtLink :to="citationHref(citation.book, citation.text, citationBookIds)" class="citation-check-link">
              回原文核对 <AugurIcon name="arrow" />
            </NuxtLink>
          </div>
        </div>
      </section>

      <!-- 应验簿 -->
      <section id="claims" class="report-section">
        <div class="report-section-head">
          <div>
            <h2 class="report-title">可验证断言</h2>
            <p class="report-sub">已自动写入应验簿。到期后由你亲自回填，系统不会替你判定。</p>
          </div>
          <NuxtLink to="/ledger" class="btn btn-outline btn-sm">打开应验簿 →</NuxtLink>
        </div>
        <div v-if="claimError" class="status-message error" style="margin-bottom: 12px">{{ claimError }}</div>
        <div v-if="detail.claims.length" class="claim-list">
          <div v-for="claim in detail.claims" :key="claim.id" class="claim-item">
            <div class="claim-top">
              <span class="claim-master">{{ masterMeta(claim.masterId).name }} · {{ masterMeta(claim.masterId).school }}</span>
              <span class="claim-due">截止 {{ formatDate(claim.dueAt) }} · {{ dueLabel(claim.dueAt) }}</span>
            </div>
            <p class="claim-text">{{ claim.text }}</p>
            <div class="claim-actions no-print">
              <span class="tag" :class="claimStatusClass(claim.status)">{{ claimStatusLabel(claim.status) }}</span>
              <button class="btn btn-outline btn-sm" :disabled="updatingClaim === claim.id" @click="updateClaim(claim, 'hit')">已应验</button>
              <button class="btn btn-outline btn-sm" :disabled="updatingClaim === claim.id" @click="updateClaim(claim, 'miss')">未应验</button>
              <button class="btn btn-ghost btn-sm" :disabled="updatingClaim === claim.id" @click="updateClaim(claim, 'unknown')">说不清</button>
            </div>
          </div>
        </div>
        <div v-else class="empty-state">
          <strong>本次报告没有抽出可验证断言</strong>
          <p>这通常发生在问题过于抽象时。换一种带时间范围的问法，更容易形成可回填的记录。</p>
        </div>
      </section>

      <!-- 投票 -->
      <section id="vote" class="report-section no-print">
        <div class="vote-card">
          <div class="vote-head">
            <div>
              <h2 class="report-title" style="font-size: 21px">哪一师的观点更贴近你的处境？</h2>
              <p class="report-sub">投票只反映“哪份解读对你有帮助”，不代表准确率承诺；样本不足 5 场时榜单只显示“见习”。</p>
            </div>
            <span v-if="detail.vote.choice" class="tag tag-good">你已投票</span>
          </div>
          <div class="vote-options">
            <button
              type="button"
              class="vote-btn"
              :class="{ selected: detail.vote.choice === 'a' }"
              :disabled="voting"
              @click="vote('a')"
            >
              <strong>甲 · {{ masterMeta(detail.match.answers[0]?.masterId ?? '').name }}</strong>
              <span>{{ masterMeta(detail.match.answers[0]?.masterId ?? '').school }} · {{ detail.vote.counts.a }} 票</span>
            </button>
            <button
              type="button"
              class="vote-btn"
              :class="{ selected: detail.vote.choice === 'b' }"
              :disabled="voting"
              @click="vote('b')"
            >
              <strong>乙 · {{ masterMeta(detail.match.answers[1]?.masterId ?? '').name }}</strong>
              <span>{{ masterMeta(detail.match.answers[1]?.masterId ?? '').school }} · {{ detail.vote.counts.b }} 票</span>
            </button>
            <button
              type="button"
              class="vote-btn"
              :class="{ selected: detail.vote.choice === 'draw' }"
              :disabled="voting"
              @click="vote('draw')"
            >
              <strong>各有启发 · 平手</strong>
              <span>两份都提供了不同的角度 · {{ detail.vote.counts.draw }} 票</span>
            </button>
          </div>
          <p v-if="voteError" class="status-message error" style="margin-top: 12px">{{ voteError }}</p>
          <div class="vote-counts">
            当前共 {{ detail.vote.counts.a + detail.vote.counts.b + detail.vote.counts.draw }} 票 · 票数与榜单在「三师」页可见
          </div>
        </div>
      </section>

      <!-- AI 会诊补充 -->
      <section class="report-section no-print">
        <div class="agent-box">
          <div class="agent-head">
            <div>
              <span class="agent-kicker">可选 · 第三位整理者</span>
              <h2 class="agent-title">AI 会诊补充</h2>
              <p class="agent-sub">两师说完，由模型再做一次克制的交叉整理。</p>
            </div>
            <button type="button" class="btn btn-jade agent-cta" :disabled="agentLoading" @click="runAgent">
              {{ agentLoading ? '正在整理…' : '请求 AI 会诊补充' }}
            </button>
          </div>
          <p v-if="agentError" class="status-message error" style="margin-top: 14px">{{ agentError }}</p>

          <div v-if="agentResult" class="agent-result">
            <div class="agent-result-head">
              <div class="agent-result-label">
                <span class="agent-seal" aria-hidden="true">议</span>
                <div>
                  <strong>会诊提要</strong>
                  <span>{{ agentResult.mode === 'mastra' ? (agentModelLabel || 'Mastra 模型') : '本地规则' }}</span>
                </div>
              </div>
              <div v-if="agentResult.harness" class="agent-pills">
                <span v-if="agentResult.mode === 'mastra'" class="agent-pill">整理 {{ agentSeconds }}s</span>
                <span v-if="agentResult.harness.attempts.length > 1" class="agent-pill">尝试 {{ agentResult.harness.attempts.length }} 次</span>
                <span v-if="agentResult.harness.fallbackUsed" class="agent-pill is-warm">已回退备用</span>
                <span v-if="agentResult.harness.degraded" class="agent-pill is-warm">已降级本地规则</span>
                <span v-if="agentResult.harness.tokens" class="agent-pill">Token {{ agentResult.harness.tokens }}</span>
              </div>
            </div>

            <div v-if="agentPoints.length" class="agent-points">
              <div v-for="(point, i) in agentPoints" :key="i" class="agent-point" :class="{ 'is-lead': i === 0 }">
                <span class="agent-point-no">{{ i + 1 }}</span>
                <p>{{ point }}</p>
              </div>
            </div>
            <p v-else class="agent-empty">本次没有生成模型补充，已保留上面的两师会诊结果。</p>

            <details v-if="agentResult.passages?.length" class="agent-sources">
              <summary>
                <span>可核对古籍</span>
                <strong>{{ agentResult.passages.length }} 则</strong>
                <em>展开查看</em>
              </summary>
              <div class="agent-source-list">
                <blockquote v-for="(passage, i) in agentResult.passages" :key="i">
                  <p>{{ passage.text }}</p>
                  <cite>——《{{ passage.book }}》{{ passage.loc }}</cite>
                </blockquote>
              </div>
            </details>
          </div>
        </div>
      </section>
    </template>
  </div>
</template>