<script setup lang="ts">
useHead({
  title: '摇签 · 一签一问',
  meta: [
    {
      name: 'description',
      content:
        'Augur 摇签：选一个此刻的心境，摇一支签，配一卦梅花易数。签不替你断命，只借四句签诗、一卦梅花，照见此刻气机与可走的一步。仅供娱乐与自省，不预测现实。',
    },
  ],
})

interface OracleSign {
  no: number
  title: string
  glyph: string
  level: string
  poem: string[]
  reading: string
  yi: string[]
  ji: string[]
}

interface OracleDraw {
  sign: OracleSign
  hexagram: {
    ben: string
    hu: string
    bian: string
    moving: number
    ti: string
    yong: string
    relation: string
    relationKey: string
    lines: number[]
    numbers: number[]
    total: number
    lunar: string
  }
  relationHint: string
  insight: {
    theme: string
    themeLabel: string
    intent: string
    intentLabel: string
    stance: string
    echo: string
    reading: string
    nextStep: string
    note: string
  }
  drawnAt: string
  theme: string
  question: string | null
}

const themes = [
  { value: 'general', label: '随缘', hint: '不设主题，只看此刻气象' },
  { value: 'career', label: '前程', hint: '工作、选择与行动' },
  { value: 'study', label: '学业', hint: '考试、专注与积累' },
  { value: 'love', label: '缘分', hint: '关系、沟通与心意' },
  { value: 'inspire', label: '灵感', hint: '创作、点子与破局' },
] as const

const theme = ref<string>('general')
const question = ref('')
const loading = ref(false)
const shaking = ref(false)
const errorText = ref('')
const result = ref<OracleDraw | null>(null)
const recent = ref<OracleDraw[]>([])
const copied = ref(false)

const reversedLines = computed(() => (result.value ? [...result.value.hexagram.lines].reverse() : []))
const shareText = computed(() => {
  if (!result.value) return ''
  const s = result.value.sign
  const insight = result.value.insight
  return `Augur 摇签 · 第 ${s.no} 签「${s.title}」\n${s.poem.join('\n')}\n\n${insight.echo}\n气机落点：${insight.stance}\n${insight.reading}\n可行一步：${insight.nextStep}\n\n签文原解：${s.reading}\n\n宜：${s.yi.join('、')}\n忌：${s.ji.join('、')}\n\n此解仅供娱乐与自省，不作吉凶断语，亦不代你落子。`
})

function themeLabel(value: string): string {
  return themes.find((item) => item.value === value)?.label ?? '随缘'
}

function formatTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

function isMoving(indexFromTop: number): boolean {
  if (!result.value) return false
  const { lines, moving } = result.value.hexagram
  return indexFromTop === lines.length - Number(moving)
}

function levelClass(level: string): string {
  if (level === '上吉') return 'is-top'
  if (level === '中吉') return 'is-mid'
  if (level === '蓄势') return 'is-wait'
  return 'is-plain'
}

function selectRecent(item: OracleDraw) {
  result.value = item
  copied.value = false
}

async function shake() {
  if (loading.value) return
  errorText.value = ''
  copied.value = false
  loading.value = true
  shaking.value = true
  const reduceMotion =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const startedAt = Date.now()
  try {
    const res = await $fetch<{ ok: boolean; data: OracleDraw }>('/api/oracle/draw', {
      method: 'POST',
      body: {
        theme: theme.value,
        ...(question.value.trim() ? { question: question.value.trim() } : {}),
      },
    })
    const wait = Math.max(0, (reduceMotion ? 100 : 820) - (Date.now() - startedAt))
    if (wait) await new Promise((resolve) => setTimeout(resolve, wait))
    result.value = res.data
    recent.value = [
      res.data,
      ...recent.value.filter((item) => item.drawnAt !== res.data.drawnAt),
    ].slice(0, 4)
  } catch (error) {
    const data = (error as { data?: { data?: { message?: string } } })?.data?.data
    errorText.value = data?.message ?? '签筒一时没摇开，请稍后再试。'
  } finally {
    loading.value = false
    shaking.value = false
  }
}

async function copyShare() {
  if (!shareText.value) return
  try {
    await navigator.clipboard.writeText(shareText.value)
    copied.value = true
    window.setTimeout(() => (copied.value = false), 1800)
  } catch {
    copied.value = false
  }
}
</script>

<template>
  <div class="oracle-page">
    <section class="oracle-head container">
      <p class="breadcrumb">
        <NuxtLink to="/">首页</NuxtLink><span>/</span><span>摇签</span>
      </p>
      <div class="oracle-head-grid">
        <div>
          <p class="eyebrow">签筒 · 一签一卦，照见此刻气机</p>
          <h1 class="page-title oracle-title">摇一签，<span class="oracle-brush">照见此刻气机</span></h1>
          <p class="page-desc">
            选一个此刻的心境，心里默念一件小事，摇出一支签。签不替你断命，也不替你做决定；只借四句签诗、一卦梅花，照见此刻气机与可走的一步。
          </p>
          <div class="oracle-disclaimer">
            <span><AugurIcon name="spark" /> 仅供娱乐与自省</span>
            <span><AugurIcon name="shield" /> 不预测现实结果</span>
            <span><AugurIcon name="lock" /> 不登录 · 不保存记录</span>
          </div>
        </div>
        <div class="oracle-head-seal" aria-hidden="true">
          <span>签</span>
          <small>AUGUR · ORACLE</small>
        </div>
      </div>
    </section>

    <section class="container">
      <div class="oracle-layout">
        <div class="oracle-stage panel">
          <div class="tube-stage" :class="{ shaking, revealed: !!result }">
            <svg class="tube-svg" viewBox="0 0 300 360" role="img" aria-label="Augur 签筒">
              <defs>
                <linearGradient id="oracleTubeWood" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" stop-color="#b78f57" />
                  <stop offset="0.42" stop-color="#e4c890" />
                  <stop offset="0.72" stop-color="#caa56c" />
                  <stop offset="1" stop-color="#a57d48" />
                </linearGradient>
                <linearGradient id="oracleStickWood" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" stop-color="#d3b17a" />
                  <stop offset="0.5" stop-color="#f1dfb8" />
                  <stop offset="1" stop-color="#c8a36b" />
                </linearGradient>
                <radialGradient id="oracleGlow" cx="50%" cy="45%" r="50%">
                  <stop offset="0" stop-color="#aa8547" stop-opacity="0.32" />
                  <stop offset="0.6" stop-color="#aa8547" stop-opacity="0.1" />
                  <stop offset="1" stop-color="#aa8547" stop-opacity="0" />
                </radialGradient>
              </defs>
              <circle cx="150" cy="188" r="138" fill="url(#oracleGlow)" />
              <circle
                cx="150"
                cy="188"
                r="112"
                fill="none"
                stroke="#aa8547"
                stroke-width="1"
                stroke-dasharray="2 8"
                opacity="0.55"
              />
              <g class="tube-sticks">
                <g
                  v-for="(_, i) in 7"
                  :key="i"
                  :transform="`rotate(${(i - 3) * 5} 150 300) translate(${(i - 3) * 15} ${-20 - (i % 3) * 14})`"
                >
                  <rect
                    x="143"
                    y="40"
                    width="14"
                    height="242"
                    rx="7"
                    fill="url(#oracleStickWood)"
                    stroke="#8c6738"
                    stroke-width="1"
                  />
                  <rect x="143" y="52" width="14" height="17" rx="4" fill="#a43a2c" opacity="0.9" />
                  <text x="150" y="64.5" text-anchor="middle" font-size="9" fill="#fbf8f1" font-family="serif">签</text>
                </g>
              </g>
              <path
                d="M94 242 Q96 338 150 348 Q204 338 206 242 Z"
                fill="url(#oracleTubeWood)"
                stroke="#8a6435"
                stroke-width="2"
              />
              <ellipse cx="150" cy="242" rx="56" ry="13" fill="#6e4f2c" />
              <ellipse cx="150" cy="241" rx="47" ry="9" fill="#3d2b19" />
              <path d="M116 268 Q150 276 184 268" fill="none" stroke="#f7ecd4" stroke-width="1.3" opacity="0.62" />
              <rect x="122" y="282" width="56" height="34" rx="5" fill="#a43a2c" opacity="0.92" />
              <text
                x="150"
                y="304"
                text-anchor="middle"
                font-size="15"
                fill="#fbf8f1"
                font-family="serif"
                letter-spacing="1.5"
              >
                Augur
              </text>
              <path d="M112 332 Q150 342 188 332" fill="none" stroke="#7f5a2d" stroke-width="1.2" opacity="0.45" />
            </svg>
          </div>
          <div class="tube-caption">
            <span class="tube-mark">A · 签</span>
            <p v-if="shaking">签筒轻摇，听一听落签的声音……</p>
            <p v-else-if="result">签已落定。再看一眼，它是否照见了什么。</p>
            <p v-else>先静一静，在心里念一件此刻挂念的小事。</p>
          </div>
        </div>

        <div class="oracle-controls panel">
          <h2 class="panel-title">先定一个心境</h2>
          <p class="panel-sub">不必把问题写得很重。摇签是轻量的小仪式；真的难事，请回问事会诊。</p>
          <div class="oracle-theme-grid" role="group" aria-label="摇签主题">
            <button
              v-for="item in themes"
              :key="item.value"
              type="button"
              class="oracle-theme"
              :class="{ active: theme === item.value }"
              @click="theme = item.value"
            >
              <strong>{{ item.label }}</strong>
              <span>{{ item.hint }}</span>
            </button>
          </div>

          <label class="field" style="margin-top: 18px">
            <span class="field-label">
              <span>心里念着的事</span>
              <small>{{ question.length }} / 60 · 可不填</small>
            </span>
            <input
              v-model="question"
              class="input"
              maxlength="60"
              placeholder="例如：这个新想法值不值得试一下？"
              @keydown.enter.prevent="shake"
            />
          </label>
          <p class="form-hint oracle-privacy">不登录、不保存问题与结果；只用于本次摇签。</p>

          <button
            type="button"
            class="btn btn-primary btn-lg btn-block oracle-draw-btn"
            :disabled="loading"
            @click="shake"
          >
            <AugurIcon name="spark" />
            {{ loading || shaking ? '签筒摇动中…' : result ? '再摇一签' : '摇一签' }}
          </button>

          <div v-if="errorText" class="status-message error oracle-error" role="alert">{{ errorText }}</div>

          <div v-if="recent.length > 1" class="oracle-recent">
            <span>刚才摇到</span>
            <div class="oracle-recent-list">
              <button
                v-for="item in recent"
                :key="item.drawnAt"
                type="button"
                class="oracle-recent-chip"
                :class="{ active: result?.drawnAt === item.drawnAt }"
                @click="selectRecent(item)"
              >
                {{ item.sign.glyph }} · {{ item.sign.title }}
                <small>{{ formatTime(item.drawnAt) }}</small>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div v-if="result" class="oracle-result" aria-live="polite">
        <article class="sign-card">
          <div class="sign-card-top">
            <span class="sign-no">第 {{ result.sign.no }} 签 · {{ themeLabel(result.theme) }}</span>
            <span class="sign-level" :class="levelClass(result.sign.level)">{{ result.sign.level }}</span>
          </div>
          <div class="sign-seal" aria-hidden="true">{{ result.sign.glyph }}</div>
          <h2 class="sign-title">{{ result.sign.title }}</h2>
          <div class="sign-poem">
            <p v-for="line in result.sign.poem" :key="line">{{ line }}</p>
          </div>
          <div class="sign-insight">
            <div class="sign-insight-head">
              <span class="sign-label">签落你事 · {{ result.insight.intentLabel }}</span>
              <span class="insight-stance">{{ result.insight.stance }}</span>
            </div>
            <p class="insight-echo">{{ result.insight.echo }}</p>
            <p class="insight-reading">{{ result.insight.reading }}</p>
            <p class="insight-step"><strong>可行一步</strong>{{ result.insight.nextStep }}</p>
            <p class="insight-note">{{ result.insight.note }}</p>
          </div>

          <div class="sign-reading">
            <span class="sign-label">签文原解</span>
            <p>{{ result.sign.reading }}</p>
          </div>
          <div class="sign-actions">
            <div class="sign-action is-yi">
              <span>宜</span>
              <ul>
                <li v-for="item in result.sign.yi" :key="item">{{ item }}</li>
              </ul>
            </div>
            <div class="sign-action is-ji">
              <span>忌</span>
              <ul>
                <li v-for="item in result.sign.ji" :key="item">{{ item }}</li>
              </ul>
            </div>
          </div>
          <div class="sign-foot">
            <button type="button" class="btn btn-outline btn-sm" @click="copyShare">
              {{ copied ? '已复制签文' : '复制这一签' }}
            </button>
            <span>签文为站内原创，仅供娱乐与自省</span>
          </div>
        </article>

        <aside class="hex-card panel">
          <p class="eyebrow">梅花易数 · 报数起卦</p>
          <div class="hex-head">
            <div>
              <h3>{{ result.hexagram.ben }}</h3>
              <p>本卦 · 此刻的气象</p>
            </div>
            <span class="tag tag-gold">{{ result.hexagram.relation }}</span>
          </div>
          <div class="hex-lines" aria-label="六爻卦象">
            <div
              v-for="(line, idx) in reversedLines"
              :key="idx"
              class="hex-line"
              :class="{ yin: line === 0, moving: isMoving(idx) }"
            >
              <template v-if="line === 0"><i /><i /></template>
              <i v-else />
            </div>
            <span class="hex-moving">第 {{ result.hexagram.moving }} 爻动</span>
          </div>
          <div class="hex-grid">
            <div>
              <dt>互卦 · 过程</dt>
              <dd>{{ result.hexagram.hu }}</dd>
            </div>
            <div>
              <dt>变卦 · 趋势</dt>
              <dd>{{ result.hexagram.bian }}</dd>
            </div>
            <div>
              <dt>体 · 主</dt>
              <dd>{{ result.hexagram.ti }}</dd>
            </div>
            <div>
              <dt>用 · 客</dt>
              <dd>{{ result.hexagram.yong }}</dd>
            </div>
          </div>
          <p class="hex-hint">{{ result.relationHint }}</p>
          <div class="hex-meta">
            <span>{{ result.hexagram.lunar }}</span>
            <span>起卦数 {{ result.hexagram.numbers.join(' · ') }}（合 {{ result.hexagram.total }}）</span>
          </div>
          <NuxtLink to="/chart?tab=meihua" class="btn btn-outline btn-sm">去排盘工作台细看 →</NuxtLink>
        </aside>
      </div>

      <div v-else class="oracle-empty">
        <div class="tip-card">
          <h4>怎么玩</h4>
          <ol>
            <li>选一个此刻最接近的主题，问题可不写。</li>
            <li>点一下“摇一签”，等签筒落定。</li>
            <li>先读签诗与「签落你事」，再看签文原解与梅花卦象；把它当作一面镜子，而不是断语。</li>
          </ol>
        </div>
        <div class="tip-card">
          <h4>想认真问一件事？</h4>
          <p>摇签只适合轻量娱乐。真正影响生活的选择，请去问事页写下具体处境，让确定性排盘和两师会诊帮你拆解。</p>
          <NuxtLink to="/divine" class="btn btn-jade btn-sm">去问事会诊 →</NuxtLink>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.oracle-page {
  padding-bottom: 76px;
}

@media (max-width: 860px) {
  .oracle-page {
    padding-bottom: 104px;
  }
}

.oracle-head {
  padding-top: 34px;
  padding-bottom: 14px;
}

.oracle-head-grid {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 28px;
}

.oracle-title {
  max-width: 720px;
}

.oracle-brush {
  position: relative;
  display: inline-block;
  color: var(--red-deep);
  padding: 0 0.08em;
  background: linear-gradient(transparent 62%, rgba(164, 58, 44, 0.16) 62%, rgba(164, 58, 44, 0.16) 92%, transparent 92%);
}

.oracle-disclaimer {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 16px;
}

.oracle-disclaimer span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border: 1px solid var(--line-soft);
  border-radius: 999px;
  background: var(--wash-soft);
  color: var(--ink-soft);
  font-size: 12px;
}


.oracle-disclaimer svg {
  width: 14px;
  height: 14px;
  color: var(--gold);
}

.oracle-head-seal {
  flex: 0 0 auto;
  width: 126px;
  height: 126px;
  border-radius: 50%;
  border: 1px solid rgba(164, 58, 44, 0.55);
  box-shadow: inset 0 0 0 6px rgba(164, 58, 44, 0.05), 0 12px 30px rgba(30, 37, 33, 0.08);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  transform: rotate(4deg);
  background:
    radial-gradient(circle at 50% 38%, rgba(170, 133, 71, 0.2), transparent 62%),
    var(--card);
  color: var(--red-deep);
}

.oracle-head-seal span {
  font-family: var(--font-serif);
  font-size: 50px;
  line-height: 1;
  font-weight: 700;
}

.oracle-head-seal small {
  font-size: 9px;
  letter-spacing: 0.16em;
  color: var(--muted);
}

.oracle-layout {
  display: grid;
  grid-template-columns: minmax(0, 0.92fr) minmax(0, 1.08fr);
  gap: 24px;
  align-items: stretch;
  margin-top: 14px;
}

.oracle-stage {
  position: relative;
  overflow: hidden;
  min-height: 590px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  background:
    radial-gradient(circle at 50% 42%, rgba(170, 133, 71, 0.17), transparent 52%),
    linear-gradient(160deg, var(--card-strong), var(--card));
}

.oracle-stage::before,
.oracle-stage::after {
  content: '';
  position: absolute;
  width: 180px;
  height: 180px;
  border-radius: 50%;
  border: 1px dashed rgba(170, 133, 71, 0.26);
  pointer-events: none;
}

.oracle-stage::before {
  top: -86px;
  right: -70px;
}

.oracle-stage::after {
  bottom: -106px;
  left: -82px;
}

.tube-stage {
  position: relative;
  width: 100%;
  display: flex;
  justify-content: center;
}

.tube-svg {
  width: min(100%, 322px);
  height: auto;
  filter: drop-shadow(0 22px 26px rgba(93, 66, 28, 0.16));
  transition: transform 0.4s ease, filter 0.4s ease;
}

.tube-stage.revealed .tube-svg {
  filter: drop-shadow(0 22px 34px rgba(170, 133, 71, 0.3));
}

.tube-stage.shaking .tube-svg {
  animation: oracle-shake 0.42s ease-in-out infinite;
}

.tube-stage.shaking .tube-sticks {
  transform-origin: 150px 300px;
  animation: oracle-sticks 0.42s ease-in-out infinite;
}

.tube-caption {
  text-align: center;
  position: relative;
  z-index: 1;
  padding: 0 20px;
}

.tube-mark {
  display: inline-block;
  font-size: 10px;
  letter-spacing: 0.28em;
  color: var(--gold);
  border: 1px solid rgba(170, 133, 71, 0.35);
  border-radius: 999px;
  padding: 3px 12px 3px 15px;
  margin-bottom: 8px;
}

.tube-caption p {
  color: var(--ink-soft);
  font-family: var(--font-serif);
  font-size: 15px;
  letter-spacing: 0.04em;
}

.oracle-controls {
  display: flex;
  flex-direction: column;
}

.oracle-theme-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.oracle-theme {
  text-align: left;
  padding: 12px 12px 11px;
  border-radius: 12px;
  border: 1px solid var(--line-soft);
  background: var(--card-strong);
  transition: all 0.18s ease;
}

.oracle-theme strong {
  display: block;
  font-family: var(--font-serif);
  font-size: 16px;
  letter-spacing: 0.06em;
}

.oracle-theme span {
  display: block;
  margin-top: 2px;
  font-size: 11px;
  line-height: 1.5;
  color: var(--muted);
}

.oracle-theme:hover {
  border-color: var(--line);
  transform: translateY(-1px);
}

.oracle-theme.active {
  border-color: var(--red);
  background: var(--red-soft);
  box-shadow: inset 0 0 0 1px rgba(164, 58, 44, 0.25);
}

.oracle-theme.active strong {
  color: var(--red-deep);
}

.oracle-privacy {
  margin-top: 8px;
}

.oracle-draw-btn {
  margin-top: 18px;
  gap: 8px;
}

.oracle-draw-btn svg {
  width: 18px;
  height: 18px;
}

.oracle-error {
  margin-top: 14px;
}

.oracle-recent {
  margin-top: 18px;
  padding-top: 14px;
  border-top: 1px dashed var(--line-soft);
  font-size: 12px;
  color: var(--muted);
}

.oracle-recent-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 8px;
}

.oracle-recent-chip {
  display: inline-flex;
  align-items: baseline;
  gap: 5px;
  padding: 5px 10px;
  border-radius: 999px;
  border: 1px solid var(--line-soft);
  background: var(--card-strong);
  color: var(--ink-soft);
  font-size: 12px;
  transition: all 0.16s ease;
}

.oracle-recent-chip small {
  font-size: 10px;
  color: var(--muted);
}

.oracle-recent-chip:hover,
.oracle-recent-chip.active {
  border-color: var(--gold);
  color: var(--ink);
  background: var(--gold-soft);
}

.oracle-result {
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(0, 0.92fr);
  gap: 24px;
  margin-top: 24px;
  animation: oracle-reveal 0.5s ease both;
}

.sign-card {
  position: relative;
  overflow: hidden;
  padding: 28px 30px 22px;
  border-radius: var(--radius-lg);
  border: 1px solid rgba(170, 133, 71, 0.55);
  background:
    radial-gradient(circle at 12% 8%, rgba(170, 133, 71, 0.14), transparent 38%),
    radial-gradient(circle at 92% 90%, rgba(164, 58, 44, 0.07), transparent 40%),
    var(--card-strong);
  box-shadow: 0 16px 42px rgba(30, 37, 33, 0.08);
  display: flex;
  flex-direction: column;
}

.sign-card::before {
  content: '';
  position: absolute;
  inset: 9px;
  border: 1px solid rgba(170, 133, 71, 0.22);
  border-radius: calc(var(--radius-lg) - 8px);
  pointer-events: none;
}

.sign-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  position: relative;
  z-index: 1;
}

.sign-no {
  font-size: 11px;
  letter-spacing: 0.16em;
  color: var(--muted);
}

.sign-level {
  font-size: 11px;
  letter-spacing: 0.12em;
  padding: 3px 10px;
  border-radius: 999px;
  border: 1px solid transparent;
}

.sign-level.is-top {
  color: var(--red-deep);
  background: var(--red-soft);
  border-color: rgba(164, 58, 44, 0.25);
}

.sign-level.is-mid {
  color: var(--jade-deep);
  background: var(--jade-soft);
  border-color: rgba(46, 106, 89, 0.25);
}

.sign-level.is-wait {
  color: var(--warn);
  background: var(--gold-soft);
  border-color: rgba(170, 133, 71, 0.32);
}

.sign-level.is-plain {
  color: var(--ink-soft);
  background: var(--paper-deep);
  border-color: var(--line-soft);
}

.sign-seal {
  position: absolute;
  top: 58px;
  right: 28px;
  width: 52px;
  height: 52px;
  border-radius: 10px;
  border: 1.5px solid rgba(164, 58, 44, 0.72);
  color: var(--red-deep);
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--font-serif);
  font-size: 24px;
  font-weight: 700;
  line-height: 1;
  transform: rotate(3deg);
  background: rgba(164, 58, 44, 0.04);
}

.sign-title {
  position: relative;
  z-index: 1;
  margin-top: 8px;
  text-align: center;
  font-family: var(--font-serif);
  font-size: clamp(30px, 4vw, 38px);
  letter-spacing: 0.22em;
  text-indent: 0.22em;
  color: var(--ink);
}

.sign-poem {
  position: relative;
  z-index: 1;
  margin: 12px auto 16px;
  text-align: center;
  font-family: var(--font-serif);
  font-size: 18px;
  line-height: 2;
  letter-spacing: 0.08em;
  color: var(--ink);
}

.sign-insight {
  position: relative;
  z-index: 1;
  text-align: left;
  padding: 15px 16px;
  margin-bottom: 12px;
  border-radius: 12px;
  border: 1px solid var(--line);
  background: var(--gold-soft);
}

.sign-insight-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 6px;
}

.sign-insight-head .sign-label {
  margin-bottom: 0;
}

.insight-stance {
  display: inline-flex;
  align-items: center;
  padding: 2px 11px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: var(--red-soft);
  color: var(--red-deep);
  font-family: var(--font-serif);
  font-size: 12.5px;
  font-weight: 700;
  letter-spacing: 0.04em;
}

.insight-echo {
  margin: 0 0 6px;
  font-size: 12px;
  line-height: 1.7;
  color: var(--muted);
  word-break: break-word;
}

.insight-reading {
  margin: 0 0 9px;
  font-size: 14.5px;
  line-height: 1.9;
  color: var(--ink);
}

.insight-step {
  margin: 0;
  padding-top: 8px;
  border-top: 1px dashed var(--line);
  font-size: 13px;
  line-height: 1.8;
  color: var(--ink-soft);
}

.insight-step strong {
  margin-right: 6px;
  font-family: var(--font-serif);
  color: var(--red-deep);
}

.insight-note {
  margin: 6px 0 0;
  font-size: 11px;
  line-height: 1.65;
  color: var(--muted);
}

.sign-reading {
  position: relative;
  z-index: 1;
  text-align: left;
  padding: 15px 16px;
  border-radius: 12px;
  border: 1px solid var(--line-soft);
  background: var(--wash-soft);
}

.sign-label {
  display: inline-block;
  font-family: var(--font-serif);
  font-size: 12px;
  letter-spacing: 0.24em;
  color: var(--red-deep);
  margin-bottom: 4px;
}

.sign-reading p {
  margin: 0;
  color: var(--ink-soft);
  font-size: 14.5px;
  line-height: 1.9;
}

.sign-actions {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-top: 12px;
}

.sign-action {
  padding: 11px 13px;
  border-radius: 12px;
  border: 1px solid var(--line-soft);
  background: var(--card);
}

.sign-action > span {
  display: inline-block;
  font-family: var(--font-serif);
  font-size: 17px;
  font-weight: 700;
  margin-bottom: 4px;
}

.sign-action.is-yi > span {
  color: var(--jade-deep);
}

.sign-action.is-ji > span {
  color: var(--red-deep);
}

.sign-action ul {
  margin: 0;
  padding-left: 16px;
  font-size: 12.5px;
  line-height: 1.8;
  color: var(--ink-soft);
}

.sign-foot {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 16px;
  font-size: 11px;
  color: var(--muted);
}

.hex-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

.hex-head {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
}

.hex-head h3 {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 30px;
  letter-spacing: 0.12em;
  font-weight: 700;
}

.hex-head p {
  margin-top: 2px;
  font-size: 12px;
  color: var(--muted);
}

.hex-lines {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 7px;
  align-self: center;
  margin: 22px 0 18px;
  min-width: 152px;
}

.hex-line {
  display: flex;
  gap: 10px;
  width: 130px;
  height: 10px;
  color: var(--ink);
  transition: color 0.2s ease;
}

.hex-line i {
  display: block;
  flex: 1;
  height: 100%;
  border-radius: 2px;
  background: currentColor;
}

.hex-line.moving {
  color: var(--red);
}

.hex-line.moving i {
  box-shadow: 0 0 10px rgba(164, 58, 44, 0.3);
}

.hex-moving {
  font-size: 10px;
  color: var(--muted);
  margin-top: 2px;
  letter-spacing: 0.08em;
}

.hex-grid {
  width: 100%;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  border-top: 1px solid var(--line-soft);
  border-bottom: 1px solid var(--line-soft);
  padding: 14px 0;
}

.hex-grid dt {
  font-size: 11px;
  color: var(--muted);
}

.hex-grid dd {
  margin: 2px 0 0;
  font-family: var(--font-serif);
  font-size: 17px;
  letter-spacing: 0.04em;
  color: var(--ink);
}

.hex-hint {
  width: 100%;
  margin: 14px 0 12px;
  padding: 11px 13px;
  border-left: 3px solid var(--gold);
  border-radius: 0 10px 10px 0;
  background: var(--gold-soft);
  color: var(--ink-soft);
  font-size: 13px;
  line-height: 1.8;
}

.hex-meta {
  display: flex;
  flex-direction: column;
  gap: 3px;
  margin-bottom: 16px;
  font-size: 11px;
  color: var(--muted);
}

.oracle-empty {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 18px;
  margin-top: 24px;
}

.oracle-empty .tip-card {
  border-radius: var(--radius);
  border: 1px solid var(--line-soft);
  background: var(--card);
  padding: 20px 22px;
}

.oracle-empty .tip-card h4 {
  font-family: var(--font-serif);
  font-size: 17px;
  letter-spacing: 0.06em;
  margin-bottom: 8px;
}

.oracle-empty .tip-card ol {
  margin: 0;
  padding-left: 18px;
  color: var(--ink-soft);
  font-size: 13px;
  line-height: 1.9;
}

.oracle-empty .tip-card p {
  color: var(--ink-soft);
  font-size: 13px;
  line-height: 1.85;
  margin-bottom: 12px;
}

@keyframes oracle-shake {
  0%, 100% { transform: rotate(-3.5deg) translateY(0); }
  50% { transform: rotate(3.5deg) translateY(-5px); }
}

@keyframes oracle-sticks {
  0%, 100% { transform: rotate(-3deg) translateY(0); }
  50% { transform: rotate(3deg) translateY(-6px); }
}

@keyframes oracle-reveal {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

@media (max-width: 960px) {
  .oracle-layout,
  .oracle-result,
  .oracle-empty {
    grid-template-columns: 1fr;
  }

  .oracle-head-seal {
    display: none;
  }

  .oracle-stage {
    min-height: 420px;
    padding: 22px;
  }

  .tube-svg {
    width: min(100%, 280px);
  }
}

@media (max-width: 560px) {
  .oracle-theme-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .sign-card {
    padding: 24px 18px 18px;
  }

  .sign-seal {
    top: 54px;
    right: 18px;
    width: 44px;
    height: 44px;
    font-size: 20px;
  }

  .sign-actions {
    grid-template-columns: 1fr;
  }

  .sign-poem {
    font-size: 16px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .tube-stage.shaking .tube-svg,
  .tube-stage.shaking .tube-sticks,
  .oracle-result {
    animation: none;
  }
}
</style>
