<script setup lang="ts">
useHead({
  title: '先算事实，再谈选择',
  meta: [
    { property: 'og:title', content: 'Augur · 先算事实，再谈选择' },
    { property: 'og:description', content: '把正在权衡的事写下来：排盘给事实，两师给视角，古籍给依据，应验簿长期校准。' },
  ],
})

interface TodayPayload {
  date: string
  lunar: string
  ganzhi?: {
    pillars: { year: string; month: string; day: string; hour: string }
    dayGan: string
    dayWuxing: string
    zodiac: string
  } | null
  ben: string
  hu: string
  bian: string
  moving: number | string
  ti: string
  yong: string
  relation: string
  text: string
  cast: {
    ben: { name: string; lines: number[] }
    hu: { name: string; lines: number[] }
    bian: { name: string; lines: number[] }
    moving: number
  }
}

const { data: statsRes } = await useFetch<{ ok: boolean; data: { books: number; chapters: number; chars: number; readings: number; users: number; claims: number } }>('/api/stats')
const { data: todayRes } = await useFetch<{ ok: boolean; data: TodayPayload }>('/api/today')
const { data: mastersRes } = await useFetch<{ ok: boolean; data: { masters: Array<{ id: string; name: string; title: string; school: string; glyph: string; method: string; status: string; stats: { rating: number; matches: number } }> } }>('/api/masters')
const { data: articlesRes } = await useFetch<{ ok: boolean; data: { items: Array<{ slug: string; title: string; subtitle: string; category: string; summary: string; readMinutes: number }> } }>('/api/articles')
const { data: booksRes } = await useFetch<{ ok: boolean; data: { books: Array<{ id: string; title: string; author: string; dynasty: string; chapters: number; chars: number; firstChapter: string | null }> } }>('/api/library/books')

const stats = computed(() => statsRes.value?.data ?? { books: 12, chapters: 98, chars: 1870466, readings: 0, users: 0, claims: 0 })
const today = computed(() => todayRes.value?.data ?? null)
const activeMasters = computed(() => (mastersRes.value?.data.masters ?? []).filter((m) => m.status === 'active'))
const articles = computed(() => articlesRes.value?.data.items ?? [])
const featuredBooks = computed(() => {
  const books = booksRes.value?.data.books ?? []
  const wanted = ['sanming-tonghui', 'ditiansui', 'ziwei-doushu', 'meihua-yishu']
  return wanted.map((id) => books.find((b) => b.id === id)).filter(Boolean).slice(0, 4) as Array<{ id: string; title: string; author: string; dynasty: string; chapters: number; chars: number; firstChapter: string | null }>
})

const question = ref('')
const domain = ref<'career' | 'love' | 'study' | 'health' | 'wealth' | 'general'>('career')
const router = useRouter()
const askDomains = DOMAIN_OPTIONS.filter((item) => item.value !== 'family')

const examples = [
  { text: '三个月内要不要换工作？', domain: 'career' },
  { text: '怎样把边界说清楚？', domain: 'love' },
  { text: '备考先补短板还是稳住长项？', domain: 'study' },
]

function submitQuestion() {
  const q = question.value.trim()
  if (q.length < 2) return
  router.push({ path: '/divine', query: { q, domain: domain.value } })
}

function useExample(item: { text: string; domain: string }) {
  question.value = item.text
  domain.value = item.domain as typeof domain.value
}

const doubledLines = (lines: number[]) => [...lines].reverse()
const isMovingLine = (indexFromTop: number, total: number, moving: number) => indexFromTop === total - Number(moving)

const steps = [
  {
    no: '01',
    label: '先排盘',
    sub: '把事实摆在桌上',
    icon: 'compass' as const,
    title: '先算清，再讨论',
    text: '写下问题与出生信息，系统先算四柱、十二宫或梅花卦。盘面事实，是后面所有讨论的起点。',
    points: ['确定性排盘内核', '出生信息可选', '约 30 秒'],
    visual: 'board',
  },
  {
    no: '02',
    label: '两师会诊',
    sub: '各说各的，不串词',
    icon: 'chat' as const,
    title: '两种视角，一起看',
    text: '两位不同门派的大师独立解读同一张盘。先看分歧，再决定哪一句更贴近你的处境。',
    points: ['独立解读', '不争谁最准', '可继续追问 AI'],
    visual: 'masters',
  },
  {
    no: '03',
    label: '回查校准',
    sub: '每句话都有来处',
    icon: 'book' as const,
    title: '把判断放回时间里',
    text: '引用的断语回到古籍原文；带日期的判断写进应验簿，到期由你亲自回填命中或未中。',
    points: ['古籍原文可核', '应验簿长期校准', '未核不伪装已核'],
    visual: 'quote',
  },
]

const activeStep = ref(0)
const currentStep = computed(() => steps[activeStep.value] ?? steps[0]!)
const mysticTab = ref<'bagua' | 'wuxing'>('bagua')
let stepTimer: ReturnType<typeof setInterval> | null = null

function chooseStep(index: number) {
  activeStep.value = index
  if (stepTimer) {
    clearInterval(stepTimer)
    stepTimer = null
  }
}

onMounted(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  stepTimer = setInterval(() => {
    activeStep.value = (activeStep.value + 1) % steps.length
  }, 6500)
})

onBeforeUnmount(() => {
  if (stepTimer) clearInterval(stepTimer)
})

const systems = [
  {
    glyph: '命',
    accent: 'red',
    art: 'bazi',
    index: '壹 · 子平八字',
    title: '看结构与节奏',
    oneLine: '你惯常用什么方式发力，当下更像扩张还是收束。',
    pills: ['四柱干支', '日主月令', '大运流年'],
    detail: '以出生时刻的四柱干支为骨架，日主与月令定底色，十神看关系模式，大运与流年给时间坐标。',
    link: '/chart?tab=bazi',
    cta: '打开八字排盘',
  },
  {
    glyph: '星',
    accent: 'jade',
    art: 'ziwei',
    index: '贰 · 紫微斗数',
    title: '看主题与宫位',
    oneLine: '这一阶段，哪个人生主题被反复推到台前。',
    pills: ['十二宫', '主辅星', '四化大限'],
    detail: '十二宫把人生切成命宫、事业、财帛、田宅、迁移等主题，主辅星、四化与大限标注阶段侧重；它擅长分层，而不是替你下吉凶判词。',
    link: '/chart?tab=ziwei',
    cta: '打开紫微排盘',
  },
  {
    glyph: '卦',
    accent: 'gold',
    art: 'meihua',
    index: '叁 · 梅花易数',
    title: '看当下之势',
    oneLine: '此刻像一张快照：转折在哪，进退如何。',
    pills: ['本卦互卦', '变卦趋势', '体用主客'],
    detail: '以起卦时刻或报数成卦：本卦是当下，互卦是过程中浮现的结构，变卦是趋势所向，体用关系看主客与进退。',
    link: '/chart?tab=meihua',
    cta: '起一卦看当下',
  },
]

const baziStems = [
  { label: '年', value: '乙', element: '木' },
  { label: '月', value: '甲', element: '木' },
  { label: '日', value: '己', element: '土' },
  { label: '时', value: '辛', element: '金' },
]
const ziweiPalaces = ['命', '兄', '夫', '子', '财', '疾', '迁', '友', '官', '田', '福', '父']
const meihuaLines = [1, 1, 0, 1, 0, 0]

const todayExpanded = ref(false)
const todayParts = computed(() => {
  const text = today.value?.text ?? ''
  const idx = text.indexOf('：')
  if (idx > 0) return { title: text.slice(0, idx), body: text.slice(idx + 1) }
  return { title: text.slice(0, 12), body: text }
})
const todayBrief = computed(() => {
  const text = todayParts.value.body
  if (todayExpanded.value || text.length <= 58) return text
  return `${text.slice(0, 58)}…`
})

const bookSeals = ['三', '滴', '紫', '梅']
</script>

<template>
  <div class="home-page">
    <!-- Hero -->
    <section class="home-hero">
      <HeroCosmos />
      <div class="container">
        <StarMansionRibbon />
        <div class="home-hero-grid">
          <div class="home-hero-copy">
            <p class="home-kicker"><AugurIcon name="spark" /> 传统文化 · 自省工具</p>
            <h1 class="home-title">
              先算<em>事实</em>，<br />
              再谈<span class="brush">选择</span>。
            </h1>
            <p class="home-lead">
              把正在权衡的事写下来。<strong>排盘给事实，两师给视角，古籍给依据。</strong>
            </p>
            <p class="home-epigraph">仰观天象，俯察人事；以盘为镜，以书为证。</p>

            <form class="hero-ask" @submit.prevent="submitQuestion">
              <div class="hero-ask-row">
                <textarea
                  v-model="question"
                  rows="2"
                  maxlength="600"
                  placeholder="例如：三个月内要不要换工作？"
                  aria-label="输入你的问题"
                  @keydown.enter.exact.prevent="submitQuestion"
                />
                <button type="submit" class="btn btn-primary btn-lg" :disabled="question.trim().length < 2">
                  开始问事
                </button>
              </div>
              <div class="hero-ask-foot">
                <div class="hero-domain-row" role="group" aria-label="问题领域">
                  <button
                    v-for="item in askDomains"
                    :key="item.value"
                    type="button"
                    class="chip"
                    :class="{ active: domain === item.value }"
                    @click="domain = item.value as typeof domain"
                  >
                    {{ item.short }}
                  </button>
                </div>
                <span class="form-hint">约 30 秒 · 无需注册</span>
              </div>
            </form>

            <div class="hero-examples">
              <button v-for="item in examples" :key="item.text" type="button" class="example-chip" @click="useExample(item)">
                {{ item.text }}
              </button>
            </div>

            <div class="home-trust-row">
              <span><AugurIcon name="clock" /> 约 30 秒</span>
              <span><AugurIcon name="lock" /> 无需注册</span>
              <span><AugurIcon name="user" /> 出生信息可选</span>
            </div>
          </div>

          <div class="home-hero-visual">
            <div class="hero-orbit-deco" aria-hidden="true"></div>
            <div class="hero-seal-wrap">
              <OrbitalSeal />
              <span class="hero-quote">观象 · 定盘 · 会诊 · 校准</span>
            </div>

            <div class="floating-note note-a">
              <span class="floating-note-icon"><AugurIcon name="compass" /></span>
              <div>
                <strong>排盘事实</strong>
                <span>四柱 · 十二宫 · 卦象</span>
              </div>
            </div>
            <div class="floating-note note-b">
              <span class="floating-note-icon jade"><AugurIcon name="chat" /></span>
              <div>
                <strong>两师会诊</strong>
                <span>独立视角，不互相串词</span>
              </div>
            </div>
            <div class="floating-note note-c">
              <span class="floating-note-icon gold"><AugurIcon name="book" /></span>
              <div>
                <strong>古籍可查</strong>
                <span>每条引文回到原文</span>
              </div>
            </div>
          </div>
        </div>

        <div class="stat-strip">
          <div class="stat-cell">
            <div class="stat-value">{{ stats.books }}<span>部</span></div>
            <div class="stat-label">公版古籍原文入库</div>
          </div>
          <div class="stat-cell">
            <div class="stat-value">{{ formatNumber(stats.chars) }}<span>字</span></div>
            <div class="stat-label">逐字可检索、可回查</div>
          </div>
          <div class="stat-cell">
            <div class="stat-value">3<span>套</span></div>
            <div class="stat-label">确定性排盘内核</div>
          </div>
          <div class="stat-cell">
            <div class="stat-value">{{ stats.readings }}<span>份</span></div>
            <div class="stat-label">已生成的问事报告</div>
          </div>
        </div>
      </div>
    </section>

    <!-- 三步演示 -->
    <section class="section how-section" data-reveal>
      <div class="container">
        <div class="home-head-center">
          <p class="eyebrow">一次问事 · 三步看懂</p>
          <h2 class="home-h2">不急着给答案，先把事情看清楚</h2>
          <p class="section-desc">点一点每一步，看看 Augur 具体在做什么。</p>
        </div>

        <div class="how-stepper" role="tablist" aria-label="问事流程">
          <button
            v-for="(step, index) in steps"
            :key="step.no"
            type="button"
            role="tab"
            class="how-step"
            :class="{ active: activeStep === index }"
            :aria-selected="activeStep === index"
            @click="chooseStep(index)"
          >
            <span class="how-step-num">{{ step.no }}</span>
            <span class="how-step-body">
              <strong>{{ step.label }}</strong>
              <span>{{ step.sub }}</span>
            </span>
            <AugurIcon name="arrow" class="how-step-arrow" />
          </button>
        </div>

        <div class="how-stage" role="tabpanel">
          <div class="how-stage-inner">
            <div class="how-stage-copy">
              <span class="stage-no"><AugurIcon :name="currentStep.icon" /> 第 {{ activeStep + 1 }} 步 / {{ currentStep.no }}</span>
              <h3>{{ currentStep.title }}</h3>
              <p>{{ currentStep.text }}</p>
              <div class="how-points">
                <span v-for="point in currentStep.points" :key="point"><AugurIcon name="check" /> {{ point }}</span>
              </div>
            </div>

            <div class="how-visual">
              <!-- 排盘预览 -->
              <div v-if="currentStep.visual === 'board'" class="preview-board">
                <div class="preview-board-head">
                  <strong>四柱排盘</strong>
                  <span>示例 · 女 · 1995-08-16 14:30</span>
                </div>
                <div class="pillar-grid">
                  <div v-for="item in baziStems" :key="item.label" class="pillar-cell">
                    <span>{{ item.label }}柱</span>
                    <strong>{{ item.value }}</strong>
                    <em>{{ item.element }}</em>
                  </div>
                </div>
                <div class="preview-hexagram">
                  <div class="preview-hexagram-row"><span>上九</span><i></i><span>木</span></div>
                  <div class="preview-hexagram-row"><span>九五</span><i></i><span>木</span></div>
                  <div class="preview-hexagram-row moving"><span>六四</span><i></i><span>动</span></div>
                  <div class="preview-hexagram-row"><span>六三</span><i></i><span>土</span></div>
                </div>
              </div>

              <!-- 会诊预览 -->
              <div v-else-if="currentStep.visual === 'masters'" class="preview-masters">
                <div class="master-bubble">
                  <span class="master-avatar">沈</span>
                  <div>
                    <strong>沈砚舟 · 子平</strong>
                    <p>「你这张盘日主偏稳，眼下不是缺机会，而是先把现有位置站稳。」</p>
                    <em>看结构 · 节奏</em>
                  </div>
                </div>
                <div class="master-bubble second">
                  <span class="master-avatar">梅</span>
                  <div>
                    <strong>梅叟 · 梅花</strong>
                    <p>「卦象上动在四爻，变化已在酝酿。先试探，再决定要不要全押。」</p>
                    <em>看当下 · 进退</em>
                  </div>
                </div>
              </div>

              <!-- 引文预览 -->
              <div v-else class="preview-quote">
                <p>日主得月令之助，宜守其常；动则有变，变则须观其所往。</p>
                <footer>
                  <span>《滴天髓》 · 卷一</span>
                  <span class="verified-badge"><AugurIcon name="check" /> 已回到原文</span>
                </footer>
              </div>
            </div>
          </div>
          <div class="stage-switch" aria-hidden="true">
            <button
              v-for="(step, index) in steps"
              :key="`dot-${step.no}`"
              type="button"
              class="stage-dot"
              :class="{ active: activeStep === index }"
              tabindex="-1"
              @click="chooseStep(index)"
            />
          </div>
        </div>
      </div>
    </section>

    <!-- 今日一卦 -->
    <section class="section-tight" data-reveal>
      <div class="container">
        <div v-if="today && today.cast" class="today-card" data-tilt>
          <div class="today-left">
            <div>
              <p class="today-date">{{ formatDate(today.date) }} · {{ today.lunar }}</p>
              <p v-if="today.ganzhi" class="today-ganzhi">
                <span class="today-ganzhi-label">今日干支</span>
                <strong>{{ today.ganzhi.pillars.year }}年 · {{ today.ganzhi.pillars.month }}月 · {{ today.ganzhi.pillars.day }}日</strong>
                <em>{{ today.ganzhi.dayGan }}{{ today.ganzhi.dayWuxing }}日主 · 属{{ today.ganzhi.zodiac }}</em>
              </p>
              <div class="today-gua">
                {{ today.ben }}
                <small>本卦 · {{ today.relation }}</small>
              </div>
            </div>
            <div class="gua-lines" aria-hidden="true">
              <div
                v-for="(line, idx) in doubledLines(today.cast.ben.lines)"
                :key="idx"
                class="gua-line"
                :class="{ yin: line === 0, moving: isMovingLine(idx, today.cast.ben.lines.length, today.cast.moving) }"
              />
            </div>
          </div>
          <div class="today-right">
            <p class="eyebrow" style="margin-bottom: 0">今日一卦 · 不是运势判决</p>
            <h2 class="today-reading-title">{{ todayParts.title }}</h2>
            <p class="today-text">
              {{ todayBrief }}
              <button
                v-if="todayParts.body.length > 58"
                type="button"
                class="link-btn"
                @click="todayExpanded = !todayExpanded"
              >
                {{ todayExpanded ? '收起' : '展开' }}
              </button>
            </p>
            <div class="today-grid">
              <div class="today-item">
                <dt>互卦 · 过程</dt>
                <dd>{{ today.hu }}</dd>
              </div>
              <div class="today-item">
                <dt>变卦 · 趋势</dt>
                <dd>{{ today.bian }}</dd>
              </div>
              <div class="today-item">
                <dt>体 · 主</dt>
                <dd>{{ today.ti }}</dd>
              </div>
              <div class="today-item">
                <dt>用 · 客</dt>
                <dd>{{ today.yong }}</dd>
              </div>
            </div>
            <div class="today-actions">
              <NuxtLink to="/chart?tab=meihua" class="btn btn-outline btn-sm">自己起一卦 →</NuxtLink>
              <NuxtLink to="/oracle" class="btn btn-primary btn-sm">摇一签玩玩 →</NuxtLink>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 三套系统 -->
    <section class="section" data-reveal>
      <div class="container">
        <div class="home-head-center">
          <p class="eyebrow">三套语言 · 各有边界</p>
          <h2 class="home-h2">三副镜片，看同一件事</h2>
          <p class="section-desc">不是三张彩票。先固定每套系统算出来的事实，再讨论怎么读。</p>
        </div>
        <div class="systems-grid">
          <article v-for="item in systems" :key="item.title" class="system-card" :data-glyph="item.glyph" :data-accent="item.accent" data-tilt>
            <div class="system-art" aria-hidden="true">
              <!-- 八字：四柱 -->
              <svg v-if="item.art === 'bazi'" viewBox="0 0 280 120">
                <circle cx="140" cy="60" r="52" fill="none" stroke="#b28a48" stroke-width="1" stroke-dasharray="3 6" opacity="0.55" />
                <circle cx="140" cy="60" r="40" fill="none" stroke="#2e6c59" stroke-width="1" opacity="0.35" />
                <g v-for="(col, i) in baziStems" :key="col.label">
                  <rect class="art-cell" :x="18 + i * 62" y="24" width="48" height="72" rx="12" />
                  <text :x="42 + i * 62" y="40" text-anchor="middle" font-size="10" class="art-label">{{ col.label }}</text>
                  <text :x="42 + i * 62" y="70" text-anchor="middle" font-size="30" font-family="'Augur Kai', serif" class="art-glyph">{{ col.value }}</text>
                  <text :x="42 + i * 62" y="88" text-anchor="middle" font-size="10" class="art-accent">{{ col.element }}</text>
                </g>
              </svg>
              <!-- 紫微：十二宫 -->
              <svg v-else-if="item.art === 'ziwei'" viewBox="0 0 280 120">
                <g v-for="(palace, i) in ziweiPalaces" :key="palace">
                  <rect class="art-cell" :x="12 + (i % 4) * 64" :y="10 + Math.floor(i / 4) * 34" width="54" height="26" rx="8" />
                  <text :x="39 + (i % 4) * 64" :y="27 + Math.floor(i / 4) * 34" text-anchor="middle" font-size="12" font-family="'Augur Kai', serif" class="art-glyph-soft">{{ palace }}</text>
                </g>
              </svg>
              <!-- 梅花：卦象 -->
              <svg v-else viewBox="0 0 280 120">
                <circle class="art-ring" cx="140" cy="60" r="54" stroke-width="1" stroke-dasharray="4 6" opacity="0.5" />
                <g v-for="(line, i) in meihuaLines" :key="`line-${i}`">
                  <template v-if="line === 1">
                    <rect class="art-line" x="100" :y="22 + i * 13" width="80" height="7" rx="3.5" opacity="0.84" />
                  </template>
                  <template v-else>
                    <rect class="art-line" x="100" :y="22 + i * 13" width="34" height="7" rx="3.5" opacity="0.84" />
                    <rect class="art-line accent" x="146" :y="22 + i * 13" width="34" height="7" rx="3.5" opacity="0.95" />
                  </template>
                </g>
                <circle class="art-dot red" cx="236" cy="40" r="4" />
                <circle class="art-dot jade" cx="42" cy="78" r="4" />
              </svg>
            </div>
            <span class="system-index">{{ item.index }}</span>
            <h3>{{ item.title }}</h3>
            <p class="system-one-line">{{ item.oneLine }}</p>
            <div class="system-pills">
              <span v-for="pill in item.pills" :key="pill">{{ pill }}</span>
            </div>
            <details class="system-more">
              <summary>它到底看什么</summary>
              <p>{{ item.detail }}</p>
            </details>
            <NuxtLink :to="item.link" class="system-link">{{ item.cta }} <AugurIcon name="arrow" /></NuxtLink>
          </article>
        </div>
        <p class="home-swipe-hint">← 左右滑动 · 逐副看 →</p>
      </div>
    </section>

    <!-- 玄览：八卦与五行 -->
    <section class="section-tight" data-reveal>
      <div class="container">
        <CloudDivider label="玄览 · 八卦与五行" />
        <div class="home-head-center">
          <p class="eyebrow">玄学图谱 · 象数入门</p>
          <h2 class="home-h2">八卦定方位，五行看流转</h2>
          <p class="section-desc">点一点卦象或五行，看古人怎样用一套符号把变化说清楚。</p>
        </div>
        <div class="mystic-mobile-tabs" role="tablist" aria-label="玄览图谱切换">
          <button
            type="button"
            role="tab"
            id="mystic-tab-bagua"
            :aria-selected="mysticTab === 'bagua'"
            :class="{ active: mysticTab === 'bagua' }"
            aria-controls="mystic-panel-bagua"
            @click="mysticTab = 'bagua'"
          >八卦玄览</button>
          <button
            type="button"
            role="tab"
            id="mystic-tab-wuxing"
            :aria-selected="mysticTab === 'wuxing'"
            :class="{ active: mysticTab === 'wuxing' }"
            aria-controls="mystic-panel-wuxing"
            @click="mysticTab = 'wuxing'"
          >五行轮转</button>
        </div>
        <div class="mystic-showcase-grid">
          <div
            class="mystic-panel"
            data-tilt
            :class="{ 'is-mobile-hidden': mysticTab !== 'bagua' }"
            id="mystic-panel-bagua"
            role="tabpanel"
            aria-labelledby="mystic-tab-bagua"
          >
            <div class="mystic-panel-head">
              <div>
                <p class="eyebrow">先天八卦 · 八方之气</p>
                <h3>八卦玄览</h3>
                <p>八种天象，各有方位、五行与一句处世提醒。</p>
              </div>
              <span class="mystic-seal-note">点击卦象切换</span>
            </div>
            <BaguaWheel />
          </div>
          <div
            class="mystic-panel"
            data-tilt
            :class="{ 'is-mobile-hidden': mysticTab !== 'wuxing' }"
            id="mystic-panel-wuxing"
            role="tabpanel"
            aria-labelledby="mystic-tab-wuxing"
          >
            <div class="mystic-panel-head">
              <div>
                <p class="eyebrow">五行生克 · 流转不息</p>
                <h3>五行轮转</h3>
                <p>外圈相生，内线相克；在生与克之间保持平衡。</p>
              </div>
              <span class="mystic-seal-note">相生 · 相克</span>
            </div>
            <FiveElementsOrbit />
          </div>
        </div>
      </div>
    </section>

    <!-- 三师 -->
    <section class="section" data-reveal>
      <div class="container">
        <div class="home-head-center">
          <p class="eyebrow">三师 · 三种门派</p>
          <h2 class="home-h2">不争谁最准，先让各自把话说完</h2>
        </div>
        <div class="home-masters">
          <NuxtLink v-for="master in activeMasters" :key="master.id" to="/masters" class="home-master" data-tilt>
            <span class="master-glyph" :class="master.id">{{ master.glyph }}</span>
            <div>
              <h4>{{ master.name }}</h4>
              <p class="school">{{ master.school }}</p>
              <p>{{ master.title }}。</p>
            </div>
          </NuxtLink>
        </div>
        <p class="home-swipe-hint">← 左右滑动 · 三位老师 →</p>
      </div>
    </section>

    <!-- 底稿：典籍 + 文章 -->
    <section class="section-tight" data-reveal>
      <div class="container">
        <div class="home-split">
          <div class="home-library-card" data-tilt>
            <div class="card-head-row">
              <div>
                <p class="eyebrow">典籍底座</p>
                <h3>{{ stats.books }} 部古籍 · {{ formatNumber(stats.chars) }} 字</h3>
              </div>
              <NuxtLink to="/library" class="btn btn-primary btn-sm">进阅览室 →</NuxtLink>
            </div>
            <div class="book-chip-grid">
              <NuxtLink
                v-for="(book, index) in featuredBooks"
                :key="book.id"
                :to="book.firstChapter ? `/library/${book.id}/${book.firstChapter}` : `/library/${book.id}`"
                class="book-chip"
              >
                <span class="book-chip-seal">{{ bookSeals[index] ?? '典' }}</span>
                <div>
                  <strong>{{ book.title }}</strong>
                  <span>{{ book.dynasty }} · {{ book.author }} · {{ book.chapters }} 章</span>
                </div>
              </NuxtLink>
            </div>
            <p class="library-foot">
              <AugurIcon name="search" /> 全部公版原文，支持繁简归一与去标点检索。
              <NuxtLink to="/knowledge" class="home-kb-link">先读知识库 →</NuxtLink>
            </p>
          </div>

          <div class="home-articles-card" data-tilt>
            <div class="card-head-row">
              <div>
                <p class="eyebrow">方法论 · 站内文章</p>
                <h3>先把工具用对</h3>
              </div>
              <NuxtLink to="/articles" class="btn btn-outline btn-sm">全部文章 →</NuxtLink>
            </div>
            <div class="home-article-list">
              <NuxtLink v-for="(item, index) in articles.slice(0, 3)" :key="item.slug" :to="`/articles/${item.slug}`" class="home-article-item">
                <span class="home-article-no">{{ String(index + 1).padStart(2, '0') }}</span>
                <div>
                  <strong>{{ item.title }}</strong>
                  <span>{{ item.category }} · {{ item.readMinutes }} 分钟</span>
                </div>
                <AugurIcon name="arrow" />
              </NuxtLink>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 边界 -->
    <section class="section-tight" data-reveal>
      <div class="container">
        <div class="boundary-card">
          <div>
            <p class="eyebrow">边界 · 写在流程里</p>
            <h3>有些问题，术数不回答。</h3>
            <p class="section-desc">安全网关先于排盘运行。命中阻断级别时，不排盘、不断语，只给出明确的求助渠道。</p>
            <NuxtLink to="/about#boundary" class="btn btn-outline btn-sm" style="margin-top: 18px">了解安全与边界 →</NuxtLink>
          </div>
          <div class="boundary-list">
            <div class="boundary-item">
              <strong><AugurIcon name="shield" /> 自伤与他伤</strong>
              <span>停止生成，提供 12356 心理援助热线与 110 / 120 指引。</span>
            </div>
            <div class="boundary-item">
              <strong><AugurIcon name="heart" /> 医疗决策</strong>
              <span>不参与诊断与用药；只谈作息、压力与陪伴。</span>
            </div>
            <div class="boundary-item">
              <strong><AugurIcon name="scale" /> 法律与投资</strong>
              <span>不替律师与持牌机构判断；只梳理时间与风险。</span>
            </div>
            <div class="boundary-item">
              <strong><AugurIcon name="user" /> 未成年人</strong>
              <span>未满 18 岁不单独排盘，建议与信任的成年人一起阅读。</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 底部行动 -->
    <section class="section" data-reveal>
      <div class="container">
        <div class="home-cta">
          <CloudDivider compact />
          <p class="eyebrow" style="justify-content: center">从一个具体的问题开始</p>
          <h2 class="section-title">把正在权衡的事，写成一句可以检验的话</h2>
          <p class="section-desc">不用先想清楚答案。写清时间、处境与约束，剩下的交给盘面、典籍和时间。</p>
          <NuxtLink to="/divine" class="btn btn-primary btn-lg">开始问事 →</NuxtLink>
        </div>
      </div>
    </section>
  </div>
</template>