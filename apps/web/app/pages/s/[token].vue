<script setup lang="ts">
import { citationBookMap, citationHref } from '~/utils/citation'

interface ChartFactView {
  kind: string
  title: string
  summary: string
  fields: Record<string, string | number | string[]>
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
  text: string
  sections: Array<{ key: string; title: string; lines: string[] }>
  facts: ChartFactView[]
  citations: CitationView[]
  notice?: string
  fallbackReason?: string
}
interface ClaimView {
  id: string
  masterId: string
  text: string
  dueAt: string
  status: 'pending' | 'hit' | 'miss' | 'unknown'
}
interface SharedView {
  question: string
  domain: string
  createdAt: string
  askedGanzhi?: {
    pillars: { year: string; month: string; day: string; hour: string }
    dayGan: string
    dayWuxing: string
  } | null
  match: { masterIds: string[]; answers: AnswerView[] }
  claims: ClaimView[]
  counts: { a: number; b: number; draw: number }
}

const route = useRoute()
const token = String(route.params.token ?? '')
const { data: res, error } = await useFetch<{ ok: boolean; data: SharedView }>(`/api/shared/${token}`, {
  key: `shared-${token}`,
})
const detail = computed(() => res.value?.data ?? null)
const { data: libraryBooks } = await useFetch<{ ok: boolean; data: { books: Array<{ id: string; title: string }> } }>('/api/library/books')
const citationBookIds = computed(() => citationBookMap(libraryBooks.value?.data.books ?? []))
const status = computed(() => (error.value ? Number(error.value.statusCode ?? 404) : 200))
if (import.meta.server) setResponseStatus(status.value === 404 ? 404 : 200)

useHead({
  title: computed(() => (detail.value ? `${detail.value.question.slice(0, 24)} · 只读分享` : '只读分享')),
  meta: [
    { name: 'robots', content: 'noindex, nofollow' },
    { name: 'description', content: 'Augur 问事报告只读分享页：盘面事实、两师会诊与古籍引文，已隐去出生信息。' },
  ],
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

function sectionLineClass(line: string) {
  return line.startsWith('>') ? 'quote-line' : ''
}
function cleanLine(line: string) {
  return line.replace(/^>\s*/, '').replace(/^- /, '')
}
</script>

<template>
  <div class="container reading-wrap">
    <div v-if="error || !detail" class="empty-state" style="margin-top: 60px">
      <strong>这份分享已撤销或链接有误</strong>
      <p>只读链接可能已被原作者停止分享。</p>
      <div style="margin-top: 18px">
        <NuxtLink to="/divine" class="btn btn-primary">我也问一件事</NuxtLink>
      </div>
    </div>

    <template v-else>
      <header class="reading-head">
        <div class="reading-meta-row">
          <span class="tag tag-red">{{ domainLabel(detail.domain) }}</span>
          <span class="tag tag-jade">两师会诊</span>
          <span class="tag tag-gold">只读分享</span>
        </div>
        <h1 class="reading-question">{{ detail.question }}</h1>
        <div class="reading-submeta">
          <span>生成于 {{ formatDateTime(detail.createdAt) }}</span>
          <span v-if="detail.askedGanzhi">干支 {{ detail.askedGanzhi.pillars.year }}年 {{ detail.askedGanzhi.pillars.month }}月 {{ detail.askedGanzhi.pillars.day }}日 · {{ detail.askedGanzhi.dayGan }}{{ detail.askedGanzhi.dayWuxing }}日主</span>
          <span>分享页已隐去出生日期与时刻</span>
        </div>
        <div class="reading-actions no-print" style="margin-top: 18px">
          <NuxtLink to="/divine" class="btn btn-primary btn-sm">我也问一件事</NuxtLink>
          <NuxtLink to="/oracle" class="btn btn-outline btn-sm">去摇一签</NuxtLink>
          <NuxtLink to="/library" class="btn btn-outline btn-sm">典籍阅览室</NuxtLink>
        </div>
      </header>

      <div v-if="notice" class="notice-box" style="margin-top: 24px">
        <div><strong>边界提醒：</strong>{{ notice }}</div>
      </div>

      <section v-if="uniqueFacts.length" class="report-section">
        <div class="report-section-head">
          <div>
            <h2 class="report-title">盘面速览</h2>
            <p class="report-sub">先把盘面画出来，不急着看断语；原始出生日期与时刻不在分享范围内。</p>
          </div>
        </div>
        <ReportFacts :facts="uniqueFacts" />
      </section>

      <section class="report-section">
        <div class="report-section-head">
          <div>
            <h2 class="report-title">两师会诊</h2>
            <p class="report-sub">两位不同门派的大师各自解读，保留分歧，不强行合成唯一答案。</p>
          </div>
        </div>
        <div class="answers-grid">
          <article v-for="(answer, index) in detail.match.answers" :key="answer.id" class="answer-card">
            <div class="answer-card-head">
              <span class="master-glyph" :class="masterMeta(answer.masterId).classKey">{{ masterMeta(answer.masterId).glyph }}</span>
              <div>
                <h4>{{ masterMeta(answer.masterId).name }} <span class="tag" style="margin-left: 6px">{{ index === 0 ? '甲' : '乙' }}</span></h4>
                <p>{{ masterMeta(answer.masterId).school }} · {{ masterMeta(answer.masterId).title }}</p>
              </div>
            </div>
            <div class="answer-card-body">
              <div v-if="answer.fallbackReason" class="notice-box info" style="margin-bottom: 16px; padding: 10px 12px; font-size: 12px">
                {{ answer.fallbackReason }}
              </div>
              <div v-for="section in answer.sections" :key="section.key" class="answer-section">
                <h5>{{ section.title }}</h5>
                <template v-for="(line, li) in section.lines" :key="li">
                  <div v-if="sectionLineClass(line)" class="quote-line">{{ cleanLine(line) }}</div>
                  <p v-else>{{ cleanLine(line) }}</p>
                </template>
              </div>
            </div>
          </article>
        </div>
      </section>

      <section v-if="allCitations.length" class="report-section">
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

      <section v-if="detail.claims.length" class="report-section">
        <div class="report-section-head">
          <div>
            <h2 class="report-title">可验证断言</h2>
            <p class="report-sub">以下为原报告抽出的断言与回填状态，仅只读展示。</p>
          </div>
        </div>
        <div class="claim-list">
          <div v-for="claim in detail.claims" :key="claim.id" class="claim-item">
            <div class="claim-top">
              <span class="claim-master">{{ masterMeta(claim.masterId).name }} · {{ masterMeta(claim.masterId).school }}</span>
              <span class="claim-due">截止 {{ formatDate(claim.dueAt) }}</span>
            </div>
            <p class="claim-text">{{ claim.text }}</p>
            <div class="claim-actions">
              <span class="tag" :class="claimStatusClass(claim.status)">{{ claimStatusLabel(claim.status) }}</span>
            </div>
          </div>
        </div>
      </section>

      <section class="report-section no-print">
        <div class="vote-card">
          <div class="vote-head">
            <div>
              <h2 class="report-title" style="font-size: 21px">哪一师的观点更贴近这份处境？</h2>
              <p class="report-sub">只读分享页仅展示双方的已有票数，不开放投票。</p>
            </div>
          </div>
          <div class="vote-options">
            <div class="vote-btn" aria-disabled="true">
              <strong>甲 · {{ masterMeta(detail.match.answers[0]?.masterId ?? '').name }}</strong>
              <span>{{ masterMeta(detail.match.answers[0]?.masterId ?? '').school }} · {{ detail.counts.a }} 票</span>
            </div>
            <div class="vote-btn" aria-disabled="true">
              <strong>乙 · {{ masterMeta(detail.match.answers[1]?.masterId ?? '').name }}</strong>
              <span>{{ masterMeta(detail.match.answers[1]?.masterId ?? '').school }} · {{ detail.counts.b }} 票</span>
            </div>
            <div class="vote-btn" aria-disabled="true">
              <strong>各有启发 · 平手</strong>
              <span>{{ detail.counts.draw }} 票</span>
            </div>
          </div>
        </div>
      </section>
    </template>
  </div>
</template>
