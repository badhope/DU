<script setup lang="ts">
useHead({ title: '先算事实，再谈选择' })

interface TodayPayload {
  date: string
  lunar: string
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
  { text: '我在考虑三个月内换工作，应该主动出击还是先稳住现在的位置？', domain: 'career' },
  { text: '和一位重要的人沟通时，我总是在退让，接下来怎样把边界说清楚？', domain: 'love' },
  { text: '准备一场重要考试，剩余时间该补短板还是稳住长项？', domain: 'study' },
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

const systems = [
  {
    glyph: '命',
    accent: 'red',
    index: '壹 · 子平八字',
    en: 'FOUR PILLARS',
    title: '看结构与节奏',
    text: '以出生时刻的四柱干支为骨架，日主与月令定底色，十神看关系模式，大运与流年给时间坐标。它回答的是：你惯常用什么方式发力，当下更像扩张还是收束。',
    link: '/chart?tab=bazi',
    cta: '打开八字排盘',
  },
  {
    glyph: '星',
    accent: 'jade',
    index: '贰 · 紫微斗数',
    en: 'PURPLE STAR',
    title: '看主题与宫位',
    text: '十二宫把人生切成命宫、事业、财帛、田宅、迁移等主题，主辅星、四化与大限标注阶段侧重。它擅长分层：某段时间哪个主题被强调，而不是替你下吉凶判词。',
    link: '/chart?tab=ziwei',
    cta: '打开紫微排盘',
  },
  {
    glyph: '卦',
    accent: 'gold',
    index: '叁 · 梅花易数',
    en: 'PLUM BLOSSOM',
    title: '看当下之势',
    text: '以起卦时刻或报数成卦，本卦是当下，互卦是过程中浮现的结构，变卦是趋势所向，体用关系看主客与进退。它更像给此刻拍一张快照，提醒转折在哪里。',
    link: '/chart?tab=meihua',
    cta: '起一卦看当下',
  },
]

useHead({
  meta: [
    { property: 'og:title', content: '天机台 · 先算事实，再谈选择' },
    { property: 'og:description', content: '两师独立会诊、古籍原文可核、应验簿长期校准的传统文化研究平台。' },
  ],
})
</script>

<template>
  <div>
    <!-- Hero -->
    <section class="hero">
      <div class="container">
        <StarMansionRibbon />
        <div class="hero-grid">
          <div class="hero-copy">
            <p class="hero-kicker">传统文化研究 · 自省工具</p>
            <h1 class="hero-title">
              先算<em>事实</em>，<br />
              再谈<span class="brush">选择</span>。
            </h1>
            <p class="hero-lead">
              天机台把八字、紫微、梅花拆成可复核的盘面事实，再让不同门派独立会诊。每条引文回到古籍原文，每个判断写进应验簿，等时间给答案。
            </p>

            <form class="hero-ask" @submit.prevent="submitQuestion">
              <div class="hero-ask-row">
                <textarea
                  v-model="question"
                  rows="2"
                  maxlength="600"
                  placeholder="把你正在权衡的事写下来，例如：三个月内要不要换工作？"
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
                <span class="form-hint">约 30 秒 · 无需注册 · 出生信息可选</span>
              </div>
            </form>

            <div class="hero-examples">
              <button v-for="item in examples" :key="item.text" type="button" class="example-chip" @click="useExample(item)">
                {{ item.text.length > 28 ? item.text.slice(0, 28) + '…' : item.text }}
              </button>
            </div>
          </div>

          <div class="hero-seal-wrap">
            <OrbitalSeal />
            <p class="hero-quote">观象 · 定盘 · 会诊 · 校准</p>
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

    <CloudDivider label="观象 · 定盘 · 会诊 · 校准" />

    <!-- 今日一卦 -->
    <section class="section-tight">
      <div class="container">
        <div v-if="today && today.cast" class="today-card">
          <div class="today-left">
            <div>
              <p class="today-date">{{ formatDate(today.date) }} · {{ today.lunar }}</p>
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
            <h2 class="today-reading-title">{{ today.text.slice(0, 16) }}</h2>
            <p class="today-text">{{ today.text }}</p>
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
            <NuxtLink to="/chart?tab=meihua" class="btn btn-outline btn-sm">自己起一卦 →</NuxtLink>
          </div>
        </div>
      </div>
    </section>

    <!-- 三套系统 -->
    <section class="section">
      <div class="container">
        <div class="section-head">
          <div>
            <p class="eyebrow">三套语言 · 各有边界</p>
            <h2 class="section-title">三套系统，各自把话说清楚</h2>
            <p class="section-desc">
              它们不是三张彩票，而是三副焦距不同的镜片。先固定每套系统算出来的事实，再讨论解读。
            </p>
          </div>
          <NuxtLink to="/about" class="btn btn-outline btn-sm">为什么这样设计 →</NuxtLink>
        </div>
        <div class="grid-3">
          <article v-for="item in systems" :key="item.title" class="system-card" :data-glyph="item.glyph" :data-accent="item.accent">
            <span class="system-index">{{ item.index }}</span>
            <h3>{{ item.title }}</h3>
            <span class="system-en">{{ item.en }}</span>
            <p>{{ item.text }}</p>
            <NuxtLink :to="item.link" class="system-link">{{ item.cta }} →</NuxtLink>
          </article>
        </div>
      </div>
    </section>

    <!-- 玄览：八卦与五行 -->
    <section class="section-tight">
      <div class="container">
        <CloudDivider label="玄览 · 八卦与五行" />
        <div class="section-head">
          <div>
            <p class="eyebrow">玄学图谱 · 象数入门</p>
            <h2 class="section-title">八卦定方位，五行看流转</h2>
            <p class="section-desc">
              八卦是空间与处境的八种取象，五行是能量此消彼长的五种状态。点一点卦象或五行，看看古人如何用一套符号把变化说清楚。
            </p>
          </div>
        </div>
        <div class="mystic-showcase-grid">
          <div class="mystic-panel">
            <div class="mystic-panel-head">
              <div>
                <p class="eyebrow">先天八卦 · 八方之气</p>
                <h3>八卦玄览</h3>
                <p>悬于星穹之上的八种天象：每一卦都有方位、五行与处世提醒。</p>
              </div>
              <span class="mystic-seal-note">点击卦象切换</span>
            </div>
            <BaguaWheel />
          </div>
          <div class="mystic-panel">
            <div class="mystic-panel-head">
              <div>
                <p class="eyebrow">五行生克 · 流转不息</p>
                <h3>五行轮转</h3>
                <p>外圈相生，内线相克；万物在生与克之间保持微妙的平衡。</p>
              </div>
              <span class="mystic-seal-note">相生 · 相克</span>
            </div>
            <FiveElementsOrbit />
          </div>
        </div>
      </div>
    </section>

    <!-- 流程 -->
    <section class="section-tight">
      <div class="container">
        <div class="section-head">
          <div>
            <p class="eyebrow">一次问事 · 四步完成</p>
            <h2 class="section-title">每一句判断，都能往回找依据</h2>
          </div>
        </div>
        <div class="flow-strip">
          <div class="flow-step">
            <span class="flow-num">01 / 定盘</span>
            <h4>先算事实</h4>
            <p>按真太阳时排四柱与十二宫，按提问时刻起梅花卦。盘面事实是后续所有讨论的锚点。</p>
          </div>
          <div class="flow-step">
            <span class="flow-num">02 / 会诊</span>
            <h4>两师独立解读</h4>
            <p>两位不同门派的大师各拿自己的盘面，各说各的体系，同一场互不串词、不撞句。</p>
          </div>
          <div class="flow-step">
            <span class="flow-num">03 / 核验</span>
            <h4>引文回到原文</h4>
            <p>断语引用的每一句古籍，都标注书名、章节与核验状态；未核到的不会伪装成已核。</p>
          </div>
          <div class="flow-step">
            <span class="flow-num">04 / 校准</span>
            <h4>写进应验簿</h4>
            <p>带截止日期的断言自动入账，到期由你亲自回填命中、未中或说不清，长期看校准。</p>
          </div>
        </div>
      </div>
    </section>

    <!-- 三师 -->
    <section class="section">
      <div class="container">
        <div class="section-head">
          <div>
            <p class="eyebrow">三师 · 三种门派</p>
            <h2 class="section-title">不争“谁最准”，先让各自把话说完</h2>
            <p class="section-desc">沈砚舟看四柱结构，观星女史看十二宫主题，梅叟看当下卦势。榜单样本不足时只显示“见习”。</p>
          </div>
          <NuxtLink to="/masters" class="btn btn-outline btn-sm">查看三师榜单 →</NuxtLink>
        </div>
        <div class="master-mini-grid">
          <NuxtLink v-for="master in activeMasters" :key="master.id" to="/masters" class="master-mini">
            <span class="master-glyph" :class="master.id">{{ master.glyph }}</span>
            <div>
              <h4>{{ master.name }}</h4>
              <p class="school">{{ master.school }}</p>
              <p>{{ master.title }}。{{ master.method.slice(0, 42) }}…</p>
            </div>
          </NuxtLink>
        </div>
      </div>
    </section>

    <!-- 典籍 -->
    <section class="section-tight">
      <div class="container">
        <div class="section-head">
          <div>
            <p class="eyebrow">典籍底座 · 原文可查</p>
            <h2 class="section-title">十二部公版古籍，{{ formatNumber(stats.chars) }} 字全文</h2>
            <p class="section-desc">不是装饰性的“引用几句”：站内检索会做繁简归一与去标点匹配，命中直接回到章节上下文。</p>
          </div>
          <NuxtLink to="/library" class="btn btn-primary btn-sm">进入典籍阅览室 →</NuxtLink>
        </div>
        <div class="grid-4">
          <NuxtLink
            v-for="book in featuredBooks"
            :key="book.id"
            :to="book.firstChapter ? `/library/${book.id}/${book.firstChapter}` : `/library/${book.id}`"
            class="book-card"
          >
            <span class="book-dynasty">{{ book.dynasty }}</span>
            <h3>{{ book.title }}</h3>
            <span class="book-author">{{ book.author }}</span>
            <div class="book-meta">
              <span>{{ book.chapters }} 章</span>
              <span>{{ formatNumber(book.chars) }} 字</span>
            </div>
          </NuxtLink>
        </div>
      </div>
    </section>

    <!-- 文章 -->
    <section class="section">
      <div class="container">
        <div class="section-head">
          <div>
            <p class="eyebrow">方法论 · 站内文章</p>
            <h2 class="section-title">先把工具用对，再谈结果</h2>
          </div>
          <NuxtLink to="/articles" class="btn btn-outline btn-sm">全部文章 →</NuxtLink>
        </div>
        <div v-if="articles.length" class="article-feature">
          <NuxtLink :to="`/articles/${articles[0]!.slug}`" class="article-lead">
            <span class="article-cat">{{ articles[0]!.category }} · 编辑推荐</span>
            <h3>{{ articles[0]!.title }}</h3>
            <p>{{ articles[0]!.summary }}</p>
            <div class="article-card-foot">
              <span>{{ articles[0]!.subtitle }}</span>
              <span>{{ articles[0]!.readMinutes }} 分钟阅读</span>
            </div>
          </NuxtLink>
          <div class="article-list">
            <NuxtLink v-for="item in articles.slice(1, 4)" :key="item.slug" :to="`/articles/${item.slug}`" class="article-item">
              <span class="article-cat">{{ item.category }}</span>
              <h4>{{ item.title }}</h4>
            </NuxtLink>
          </div>
        </div>
      </div>
    </section>

    <!-- 边界 -->
    <section class="section-tight">
      <div class="container">
        <div class="boundary-card">
          <div>
            <p class="eyebrow">边界 · 写在流程里</p>
            <h3>有些问题，术数不回答。这不是免责声明，而是第一道门。</h3>
            <p class="section-desc" style="margin-top: 12px">
              安全网关先于排盘运行。命中阻断级别时，系统不排盘、不生成断语、不写断言，只给出明确的求助渠道。
            </p>
            <NuxtLink to="/about#boundary" class="btn btn-outline btn-sm" style="margin-top: 18px">了解安全与边界 →</NuxtLink>
          </div>
          <div class="boundary-list">
            <div class="boundary-item">
              <strong>自伤与他伤</strong>
              <span>立即停止生成，提供 12356 心理援助热线与 110 / 120 紧急求助指引。</span>
            </div>
            <div class="boundary-item">
              <strong>医疗决策</strong>
              <span>手术、用药、停药、诊断不参与；只谈作息与压力，不给医疗结论。</span>
            </div>
            <div class="boundary-item">
              <strong>法律与高杠杆投资</strong>
              <span>不替律师与持牌机构做判断；只帮助梳理时间、约束与风险承受。</span>
            </div>
            <div class="boundary-item">
              <strong>未成年人保护</strong>
              <span>未满 18 岁不单独使用排盘，提示先与监护人或信任的成年人一起阅读。</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 底部行动 -->
    <section class="section">
      <div class="container">
        <div style="text-align: center; padding: 24px 0 8px">
          <CloudDivider compact />
          <p class="eyebrow" style="justify-content: center">从一个具体的问题开始</p>
          <h2 class="section-title" style="margin-bottom: 14px">把正在权衡的事，写成一句可以检验的话</h2>
          <p class="section-desc" style="margin: 0 auto 24px">
            不用先想清楚答案。写清时间、处境与约束，剩下的交给盘面、典籍和时间。
          </p>
          <NuxtLink to="/divine" class="btn btn-primary btn-lg">开始问事 →</NuxtLink>
        </div>
      </div>
    </section>
  </div>
</template>