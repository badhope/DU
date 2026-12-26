<script setup lang="ts">
import { parseLongitudeInput } from '~/utils/form'
useHead({
  title: '排盘工作台 · 八字 / 紫微 / 梅花',
  meta: [{ name: 'description', content: 'Augur 确定性排盘工作台：真太阳时八字四柱与大运、紫微十二宫与四化、梅花本互变卦与体用关系。' }],
})

interface BaziPillar {
  label: string
  value: string
  gan: string
  zhi: string
  wuxing: string
  nayin: string
  hideGan: string[]
  shiShenGan: string
  shiShenZhi: string[]
}
interface BaziChart {
  date: string
  time: string
  dayMaster: string
  dayMasterWuxing: string
  pillars: BaziPillar[]
  wuxing: Record<string, number>
  luck?: {
    forward: boolean
    startYear: number
    startMonth: number
    startDay: number
    current: { index: number; ganZhi: string; startYear: number; endYear: number; startAge: number; endAge: number } | null
    pillars: Array<{ index: number; ganZhi: string; startYear: number; endYear: number; startAge: number; endAge: number }>
  }
  year?: { year: number; age: number; ganZhi: string }
  fact: { kind: string; title: string; summary: string; fields: Record<string, string | number | string[]> }
}
interface ZiweiStar {
  name: string
  type: string
  brightness?: string
  mutagen?: string
}
interface ZiweiPalace {
  name: string
  heavenlyStem: string
  earthlyBranch: string
  isBodyPalace: boolean
  majorStars: ZiweiStar[]
  minorStars: ZiweiStar[]
  decadal?: { range: [number, number] }
}
interface ZiweiChart {
  solarDate: string
  lunarDate: string
  chineseDate: string
  timeName: string
  timeRange: string
  fiveElementsClass: string
  soul: string
  body: string
  palaces: ZiweiPalace[]
  currentDecadal?: { palace: string; range: [number, number]; age: number } | null
  fact: { kind: string; title: string; summary: string; fields: Record<string, string | number | string[]> }
}
interface GuaView {
  lines: number[]
  name: string
}
interface MeihuaResult {
  cast: {
    upper: { name: string; symbol: string; wuxing: string; nature: string }
    lower: { name: string; symbol: string; wuxing: string; nature: string }
    moving: number
    ben: GuaView
    hu: GuaView
    bian: GuaView
    ti: { name: string; symbol: string; wuxing: string; nature: string }
    yong: { name: string; symbol: string; wuxing: string; nature: string }
    relation: string
    numbers: number[]
    total: number
  }
  fact: { kind: string; title: string; summary: string; fields: Record<string, string | number | string[]> }
}
interface SavedChart {
  id: string
  title: string
  kind: 'bazi' | 'ziwei' | 'meihua'
  input: Record<string, unknown> | null
  result: unknown
  createdAt: string
}

const route = useRoute()
const router = useRouter()
const { user, refresh: refreshUser } = useCurrentUser()

const tabs = [
  { id: 'bazi', label: '子平八字', glyph: '命' },
  { id: 'ziwei', label: '紫微斗数', glyph: '星' },
  { id: 'meihua', label: '梅花易数', glyph: '卦' },
] as const
type TabId = (typeof tabs)[number]['id']

const tab = ref<TabId>('bazi')
const form = reactive({
  date: '1995-08-16',
  time: '14:30',
  gender: 'female' as 'female' | 'male' | 'unknown',
  longitude: '' as string | number,
})
const meihuaQuestion = ref('')

const pending = reactive({ bazi: false, ziwei: false, meihua: false })
const loading = computed(() => pending[tab.value] ?? false)
const errorText = ref('')
const bazi = ref<BaziChart | null>(null)
const ziwei = ref<ZiweiChart | null>(null)
const meihua = ref<MeihuaResult | null>(null)
const meihuaAt = ref<number>(0)

function birthPayload() {
  const longitude = parseLongitudeInput(form.longitude)
  if (!longitude.ok) throw new Error(longitude.message)
  return {
    date: form.date,
    time: form.time,
    gender: form.gender,
    ...(typeof longitude.value === 'number' ? { longitude: longitude.value } : {}),
  }
}

async function runBazi() {
  pending.bazi = true
  if (tab.value === 'bazi') errorText.value = ''
  try {
    const res = await $fetch<{ ok: boolean; data: BaziChart }>('/api/charts/bazi', { method: 'POST', body: birthPayload() })
    bazi.value = res.data
  } catch (error) {
    bazi.value = null
    if (tab.value === 'bazi') errorText.value = errorMessage(error, '排盘失败，请检查出生日期与时间')
  } finally {
    pending.bazi = false
  }
}

async function runZiwei() {
  pending.ziwei = true
  if (tab.value === 'ziwei') errorText.value = ''
  try {
    const res = await $fetch<{ ok: boolean; data: ZiweiChart }>('/api/charts/ziwei', { method: 'POST', body: birthPayload() })
    ziwei.value = res.data
  } catch (error) {
    ziwei.value = null
    if (tab.value === 'ziwei') errorText.value = errorMessage(error, '排盘失败，请检查出生日期与时间')
  } finally {
    pending.ziwei = false
  }
}

async function runMeihua() {
  pending.meihua = true
  if (tab.value === 'meihua') errorText.value = ''
  try {
    const at = Date.now()
    const res = await $fetch<{ ok: boolean; data: MeihuaResult }>('/api/charts/meihua', {
      method: 'POST',
      body: { ...(meihuaQuestion.value.trim() ? { question: meihuaQuestion.value.trim() } : {}), at },
    })
    meihua.value = res.data
    meihuaAt.value = at
  } catch (error) {
    meihua.value = null
    if (tab.value === 'meihua') errorText.value = errorMessage(error, '起卦失败，请稍后再试')
  } finally {
    pending.meihua = false
  }
}

function runActive() {
  if (tab.value === 'bazi') return runBazi()
  if (tab.value === 'ziwei') return runZiwei()
  return runMeihua()
}

function switchTab(next: TabId, syncUrl = true) {
  if (tab.value !== next) {
    tab.value = next
    errorText.value = ''
    const has = next === 'bazi' ? bazi.value : next === 'ziwei' ? ziwei.value : meihua.value
    if (!has) runActive()
  }
  if (syncUrl) router.replace({ query: next === 'bazi' ? {} : { tab: next } })
}

function applyQueryTab() {
  const queryTab = String(route.query.tab ?? '')
  const next: TabId = queryTab === 'ziwei' ? 'ziwei' : queryTab === 'meihua' ? 'meihua' : 'bazi'
  if (tab.value !== next) switchTab(next, false)
}

onMounted(() => {
  const queryTab = String(route.query.tab ?? '')
  if (queryTab === 'bazi' || queryTab === 'ziwei' || queryTab === 'meihua') tab.value = queryTab
  if (form.date && form.time) runActive()
})

watch(
  () => route.query.tab,
  () => {
    if (route.path === '/chart') applyQueryTab()
  },
)

/* 八字展示 */
const wuxingOrder = ['金', '木', '水', '火', '土'] as const
const wuxingClass: Record<string, string> = { 金: 'wx-jin', 木: 'wx-mu', 水: 'wx-shui', 火: 'wx-huo', 土: 'wx-tu' }
const maxWuxing = computed(() => Math.max(1, ...Object.values(bazi.value?.wuxing ?? {})))

/* 紫微展示 */
const palacePositions = [
  { row: 4, col: 1 },
  { row: 3, col: 1 },
  { row: 2, col: 1 },
  { row: 1, col: 1 },
  { row: 1, col: 2 },
  { row: 1, col: 3 },
  { row: 1, col: 4 },
  { row: 2, col: 4 },
  { row: 3, col: 4 },
  { row: 4, col: 4 },
  { row: 4, col: 3 },
  { row: 4, col: 2 },
]
function palaceStyle(index: number) {
  const pos = palacePositions[index] ?? { row: 1, col: 1 }
  return { gridRow: pos.row, gridColumn: pos.col }
}
function isSoulPalace(name: string) {
  return name === '命宫' || name === '命'
}

/* 梅花展示 */
function reverseLines(lines: number[]) {
  return [...lines].reverse()
}
function movingFromTop(index: number, total: number, moving: number) {
  return index === total - Number(moving)
}

/* 保存盘面 */
const saving = ref(false)
const saveMessage = ref('')
const saveError = ref('')
const savedCharts = ref<SavedChart[]>([])
const loadingSaved = ref(false)

async function loadSaved() {
  if (!user.value) {
    savedCharts.value = []
    return
  }
  loadingSaved.value = true
  try {
    const res = await $fetch<{ ok: boolean; data: { items: SavedChart[] } }>('/api/saved-charts')
    savedCharts.value = res.data.items
  } catch {
    savedCharts.value = []
  } finally {
    loadingSaved.value = false
  }
}
watch(user, (value) => {
  if (value) loadSaved()
  else savedCharts.value = []
})
onMounted(async () => {
  if (!user.value) await refreshUser().catch(() => {})
})

const hasChart = computed(() => {
  if (tab.value === 'bazi') return Boolean(bazi.value)
  if (tab.value === 'ziwei') return Boolean(ziwei.value)
  return Boolean(meihua.value)
})

async function saveChart() {
  saveMessage.value = ''
  saveError.value = ''
  if (!user.value) {
    saveError.value = '请先登录后再保存盘面到个人账号。'
    return
  }
  if (!hasChart.value) {
    saveError.value = '当前还没有盘面，先排盘再保存。'
    return
  }
  saving.value = true
  try {
    const kind = tab.value
    const title =
      kind === 'meihua'
        ? `梅花 · ${meihua.value!.cast.ben.name}`
        : `${kind === 'bazi' ? '八字' : '紫微'} · ${form.date} ${form.time}`
    const body = {
      title,
      kind,
      input:
        kind === 'meihua'
          ? { question: meihuaQuestion.value.trim(), at: meihuaAt.value }
          : birthPayload(),
      result: kind === 'bazi' ? bazi.value : kind === 'ziwei' ? ziwei.value : meihua.value,
    }
    await $fetch('/api/saved-charts', { method: 'POST', body })
    saveMessage.value = '已保存到「我的」档案，可在下方或个人页查看。'
    await loadSaved()
  } catch (error) {
    saveError.value = errorMessage(error, '保存失败，请稍后再试')
  } finally {
    saving.value = false
  }
}

function loadSavedChart(item: SavedChart) {
  tab.value = item.kind
  router.replace({ query: item.kind === 'bazi' ? {} : { tab: item.kind } })
  saveMessage.value = ''
  saveError.value = ''
  if (item.kind === 'bazi' && item.result) bazi.value = item.result as BaziChart
  if (item.kind === 'ziwei' && item.result) ziwei.value = item.result as ZiweiChart
  if (item.kind === 'meihua' && item.result) {
    meihua.value = item.result as MeihuaResult
    if (item.input && typeof item.input.question === 'string') meihuaQuestion.value = item.input.question
    meihuaAt.value = item.input && typeof item.input.at === 'number' ? item.input.at : 0
  }
  if (item.kind !== 'meihua' && item.input) {
    const input = item.input as { date?: string; time?: string; gender?: string; longitude?: number }
    if (input.date) form.date = input.date
    if (input.time) form.time = input.time
    if (input.gender === 'female' || input.gender === 'male' || input.gender === 'unknown') form.gender = input.gender
    form.longitude = input.longitude !== undefined ? String(input.longitude) : ''
  }
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

async function removeSaved(id: string) {
  if (!window.confirm('确定删除这条已存盘面？删除后不可恢复。')) return
  try {
    await $fetch(`/api/saved-charts/${id}`, { method: 'DELETE' })
    savedCharts.value = savedCharts.value.filter((item) => item.id !== id)
  } catch {
    /* 忽略 */
  }
}
</script>

<template>
  <div class="container">
    <div class="page-head">
      <p class="breadcrumb"><NuxtLink to="/">首页</NuxtLink><span>/</span><span>排盘工作台</span></p>
      <h1 class="page-title">排盘工作台</h1>
      <p class="page-desc">
        三套确定性内核都在本地计算：八字与紫微支持真太阳时校正，梅花按提问时刻与问题起卦。盘面只给事实，不直接下吉凶判词。
      </p>
    </div>

    <div class="chart-layout">
      <aside class="panel chart-form-panel">
        <div class="chart-tabs" role="tablist" aria-label="排盘类型">
          <button
            v-for="item in tabs"
            :key="item.id"
            type="button"
            class="chart-tab"
            :class="{ active: tab === item.id }"
            role="tab"
            :aria-selected="tab === item.id"
            @click="switchTab(item.id)"
          >
            {{ item.label }}
          </button>
        </div>

        <template v-if="tab !== 'meihua'">
          <h2 class="panel-title">{{ tab === 'bazi' ? '出生信息 · 八字' : '出生信息 · 紫微' }}</h2>
          <p class="panel-sub">默认填入一个示例盘（1995-08-16 14:30 女），改成你自己的信息即可。</p>
          <div class="field" style="margin-bottom: 14px">
            <label class="field-label" for="chart-date">出生日期（公历）</label>
            <input id="chart-date" v-model="form.date" class="input" type="date" />
          </div>
          <div class="field" style="margin-bottom: 14px">
            <label class="field-label" for="chart-time">出生时间</label>
            <input id="chart-time" v-model="form.time" class="input" type="time" />
          </div>
          <div class="field" style="margin-bottom: 14px">
            <label class="field-label" for="chart-gender">性别<small>影响大运顺逆与大限</small></label>
            <select id="chart-gender" v-model="form.gender" class="select">
              <option value="female">女</option>
              <option value="male">男</option>
              <option value="unknown">暂不填写</option>
            </select>
          </div>
          <div class="field" style="margin-bottom: 18px">
            <label class="field-label" for="chart-lon">出生地经度<small>可选，真太阳时校正</small></label>
            <input id="chart-lon" v-model="form.longitude" class="input" type="number" step="0.01" min="70" max="140" placeholder="例如 116.40" />
          </div>
          <button type="button" class="btn btn-primary btn-block" :disabled="loading" @click="runActive">
            {{ loading ? '正在排盘…' : `排出${tab === 'bazi' ? '八字' : '紫微'}盘` }}
          </button>
        </template>

        <template v-else>
          <h2 class="panel-title">梅花易数 · 起卦</h2>
          <p class="panel-sub">留空按此刻时辰起卦；写下具体问题，会按问题文本参与「因事起卦」，同一时刻问不同的事得到不同卦。</p>
          <div class="field" style="margin-bottom: 18px">
            <label class="field-label" for="meihua-q">所问之事<small>可选</small></label>
            <textarea id="meihua-q" v-model="meihuaQuestion" class="textarea" rows="4" maxlength="300" placeholder="例如：这次合作要不要主动推进？" />
          </div>
          <button type="button" class="btn btn-primary btn-block" :disabled="loading" @click="runMeihua">
            {{ loading ? '正在起卦…' : '此刻起一卦' }}
          </button>
        </template>

        <div v-if="errorText" class="status-message error" style="margin-top: 14px">{{ errorText }}</div>

        <div style="margin-top: 20px; padding-top: 16px; border-top: 1px dashed var(--line-soft)">
          <NuxtLink
            v-if="!user"
            :to="{ path: '/login', query: { redirect: route.fullPath } }"
            class="btn btn-outline btn-block btn-sm"
          >
            登录后可保存盘面
          </NuxtLink>
          <button
            v-else
            type="button"
            class="btn btn-outline btn-block btn-sm"
            :disabled="saving || !hasChart"
            @click="saveChart"
          >
            {{ saving ? '保存中…' : hasChart ? '保存当前盘面到我的账号' : '先排盘，再保存盘面' }}
          </button>
          <p v-if="saveMessage" class="status-message success" style="margin-top: 10px; font-size: 12px">{{ saveMessage }}</p>
          <p v-if="saveError" class="status-message error" style="margin-top: 10px; font-size: 12px">
            {{ saveError }} <NuxtLink v-if="!user" to="/login" style="text-decoration: underline">去登录</NuxtLink>
          </p>
        </div>
      </aside>

      <section class="chart-result">
        <div v-if="loading" class="empty-state">
          <strong>正在计算盘面…</strong>
          <p>历法与星曜安放都在本地确定性计算。</p>
        </div>

        <!-- 八字结果 -->
        <template v-else-if="tab === 'bazi' && bazi">
          <div class="chart-result-head">
            <div>
              <p class="eyebrow">子平八字 · 四柱事实</p>
              <h3>{{ bazi.date }} {{ bazi.time }} 排盘</h3>
              <p>{{ bazi.fact.summary }}</p>
            </div>
            <span class="tag tag-red">日主 {{ bazi.dayMaster }} · {{ bazi.dayMasterWuxing }}</span>
          </div>

          <div class="bazi-summary">
            <div class="bazi-badge">日主<strong>{{ bazi.dayMaster }}{{ bazi.dayMasterWuxing }}</strong></div>
            <template v-if="bazi.luck">
              <div class="bazi-badge">大运<strong>{{ bazi.luck.forward ? '顺排' : '逆排' }}</strong></div>
              <div class="bazi-badge">起运<strong>{{ bazi.luck.startYear }}年{{ bazi.luck.startMonth }}个月{{ bazi.luck.startDay }}天</strong></div>
              <div v-if="bazi.luck.current" class="bazi-badge">当前大运<strong>{{ bazi.luck.current.ganZhi }}（{{ bazi.luck.current.startAge }}–{{ bazi.luck.current.endAge }}岁）</strong></div>
            </template>
            <div v-if="bazi.year" class="bazi-badge">流年<strong>{{ bazi.year.year }} {{ bazi.year.ganZhi }} · {{ bazi.year.age }}岁</strong></div>
          </div>

          <div class="bazi-grid">
            <article v-for="pillar in bazi.pillars" :key="pillar.label" class="pillar-card">
              <div class="pillar-head">{{ pillar.label }}</div>
              <div class="pillar-ganzhi" :class="{ day: pillar.label === '日柱' }">{{ pillar.value }}</div>
              <div class="pillar-meta">
                <div><strong>天干十神</strong> {{ pillar.shiShenGan }}</div>
                <div><strong>地支藏干</strong> {{ pillar.hideGan.join(' ') }}</div>
                <div><strong>支神</strong> {{ pillar.shiShenZhi.join(' ') }}</div>
                <div><strong>纳音</strong> {{ pillar.nayin }}</div>
                <div><strong>五行</strong> {{ pillar.wuxing }}</div>
              </div>
            </article>
          </div>

          <div class="wuxing-block">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px">
              <strong style="font-family: var(--font-serif); font-size: 17px">五行分布</strong>
              <span class="form-hint">统计口径：四柱天干地支与藏干综合计数仅供参考，不等于吉凶</span>
            </div>
            <div v-for="wx in wuxingOrder" :key="wx" class="wuxing-row">
              <span class="wuxing-label">{{ wx }}</span>
              <div class="wuxing-track">
                <div class="wuxing-fill" :class="wuxingClass[wx]" :style="{ width: `${((bazi.wuxing[wx] ?? 0) / maxWuxing) * 100}%` }" />
              </div>
              <span class="wuxing-count">{{ bazi.wuxing[wx] ?? 0 }}</span>
            </div>
          </div>

          <template v-if="bazi.luck?.pillars?.length">
            <h4 style="margin-top: 22px; font-family: var(--font-serif); font-size: 18px; letter-spacing: 0.05em">大运排布</h4>
            <div class="luck-strip">
              <div
                v-for="step in bazi.luck.pillars.slice(0, 8)"
                :key="step.index"
                class="luck-cell"
                :class="{ current: bazi.luck.current?.index === step.index }"
              >
                <div class="gz">{{ step.ganZhi }}</div>
                <div class="age">{{ step.startAge }}–{{ step.endAge }} 岁</div>
                <div class="age">{{ step.startYear }}–{{ step.endYear }}</div>
              </div>
            </div>
          </template>
        </template>

        <!-- 紫微结果 -->
        <template v-else-if="tab === 'ziwei' && ziwei">
          <div class="chart-result-head">
            <div>
              <p class="eyebrow">紫微斗数 · 十二宫事实</p>
              <h3>{{ ziwei.solarDate }} {{ ziwei.timeName }} 命盘</h3>
              <p>{{ ziwei.fact.summary }}</p>
            </div>
            <span class="tag tag-jade">{{ ziwei.fiveElementsClass }}</span>
          </div>

          <div class="ziwei-meta">
            <span>公历 <strong>{{ ziwei.solarDate }}</strong></span>
            <span>农历 <strong>{{ ziwei.lunarDate }}</strong></span>
            <span>干支 <strong>{{ ziwei.chineseDate }}</strong></span>
            <span>时辰 <strong>{{ ziwei.timeName }}（{{ ziwei.timeRange }}）</strong></span>
            <span>五行局 <strong>{{ ziwei.fiveElementsClass }}</strong></span>
            <span>命主 <strong>{{ ziwei.soul }}</strong></span>
            <span>身主 <strong>{{ ziwei.body }}</strong></span>
            <span v-if="ziwei.currentDecadal">当前大限 <strong>{{ ziwei.currentDecadal.palace }} {{ ziwei.currentDecadal.range[0] }}–{{ ziwei.currentDecadal.range[1] }} 岁</strong></span>
          </div>

          <div class="ziwei-board">
            <article
              v-for="(palace, index) in ziwei.palaces"
              :key="palace.name + index"
              class="palace-cell"
              :class="{ soul: isSoulPalace(palace.name), 'body-palace': palace.isBodyPalace }"
              :style="palaceStyle(index)"
            >
              <div class="palace-top">
                <span class="palace-name">{{ palace.name }}</span>
                <span class="palace-gz">{{ palace.heavenlyStem }}{{ palace.earthlyBranch }}</span>
              </div>
              <div class="palace-stars">
                <span
                  v-for="star in palace.majorStars"
                  :key="star.name"
                  class="star"
                  :class="{ major: true, mutagen: !!star.mutagen }"
                >
                  {{ star.name }}<span v-if="star.brightness" class="star-bright">{{ star.brightness }}</span><span v-if="star.mutagen">{{ star.mutagen }}</span>
                </span>
                <span v-for="star in palace.minorStars.slice(0, 4)" :key="star.name" class="star" :class="{ mutagen: !!star.mutagen }">
                  {{ star.name }}<span v-if="star.mutagen">{{ star.mutagen }}</span>
                </span>
              </div>
              <div v-if="palace.decadal" class="palace-decadal">大限 {{ palace.decadal.range[0] }}–{{ palace.decadal.range[1] }} 岁</div>
              <div v-if="palace.isBodyPalace" class="palace-decadal" style="color: var(--gold)">身宫</div>
            </article>

            <div class="palace-center">
              <span class="center-title">{{ ziwei.soul }} · {{ ziwei.body }}</span>
              <span class="center-sub">{{ ziwei.fiveElementsClass }} · {{ ziwei.timeName }}</span>
              <span class="center-sub">{{ ziwei.lunarDate }}</span>
              <div class="center-tags">
                <span class="tag tag-red">命主 {{ ziwei.soul }}</span>
                <span class="tag tag-jade">身主 {{ ziwei.body }}</span>
                <span v-if="ziwei.currentDecadal" class="tag tag-gold">大限 {{ ziwei.currentDecadal.range[0] }}–{{ ziwei.currentDecadal.range[1] }}</span>
              </div>
              <span class="center-sub" style="margin-top: 4px">红框为命宫，金线为身宫；星曜庙旺与四化仅作结构参考，不作吉凶定论。</span>
            </div>
          </div>
        </template>

        <!-- 梅花结果 -->
        <template v-else-if="tab === 'meihua' && meihua">
          <div class="chart-result-head">
            <div>
              <p class="eyebrow">梅花易数 · 本互变三卦</p>
              <h3>{{ meihua.cast.ben.name }}</h3>
              <p>{{ meihua.fact.summary }}</p>
            </div>
            <span class="tag tag-gold">{{ meihua.fact.fields.relation }}</span>
          </div>

          <div class="meihua-result">
            <div class="meihua-gua-row">
              <article class="gua-card main">
                <div class="gua-role">本卦 · 当下</div>
                <div class="gua-name">{{ meihua.cast.ben.name }}</div>
                <div class="gua-lines" aria-hidden="true">
                  <div
                    v-for="(line, idx) in reverseLines(meihua.cast.ben.lines)"
                    :key="idx"
                    class="gua-line"
                    :class="{ yin: line === 0, moving: movingFromTop(idx, meihua.cast.ben.lines.length, meihua.cast.moving) }"
                  />
                </div>
                <p class="form-hint" style="margin-top: 10px">第 {{ meihua.cast.moving }} 爻动（红色）</p>
              </article>
              <article class="gua-card">
                <div class="gua-role">互卦 · 过程</div>
                <div class="gua-name">{{ meihua.cast.hu.name }}</div>
                <div class="gua-lines" aria-hidden="true">
                  <div v-for="(line, idx) in reverseLines(meihua.cast.hu.lines)" :key="idx" class="gua-line" :class="{ yin: line === 0 }" />
                </div>
                <p class="form-hint" style="margin-top: 10px">中途可能浮现的结构</p>
              </article>
              <article class="gua-card">
                <div class="gua-role">变卦 · 趋势</div>
                <div class="gua-name">{{ meihua.cast.bian.name }}</div>
                <div class="gua-lines" aria-hidden="true">
                  <div v-for="(line, idx) in reverseLines(meihua.cast.bian.lines)" :key="idx" class="gua-line" :class="{ yin: line === 0 }" />
                </div>
                <p class="form-hint" style="margin-top: 10px">动爻变化后的走向</p>
              </article>
            </div>

            <div class="meihua-facts">
              <div class="meihua-fact">
                <dt>体卦 · 主</dt>
                <dd>{{ meihua.cast.ti.symbol }} {{ meihua.cast.ti.name }}（{{ meihua.cast.ti.nature }}）</dd>
              </div>
              <div class="meihua-fact">
                <dt>用卦 · 客</dt>
                <dd>{{ meihua.cast.yong.symbol }} {{ meihua.cast.yong.name }}（{{ meihua.cast.yong.nature }}）</dd>
              </div>
              <div class="meihua-fact">
                <dt>体用关系</dt>
                <dd>{{ meihua.fact.fields.relation }}</dd>
              </div>
              <div class="meihua-fact">
                <dt>起卦数</dt>
                <dd>{{ meihua.cast.numbers.join(' · ') }}（合 {{ meihua.cast.total }}）</dd>
              </div>
            </div>

            <div class="notice-box info">
              <div>
                <strong>怎么读这卦：</strong>先看本卦当下结构，再看互卦过程里可能出现的变量，最后看变卦趋向；体用关系只描述主客与消耗，不代表事件概率。同一个问题反复起卦直到满意，只会得到选择性偏差。
              </div>
            </div>
          </div>
        </template>

        <div v-else-if="!loading" class="empty-state">
          <strong>填写左侧信息后开始排盘</strong>
          <p>结果会显示在这里，并标明每一项事实的来源与口径。</p>
        </div>

        <!-- 已保存盘面 -->
        <div v-if="user" class="card card-pad" style="margin-top: 26px">
          <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 12px">
            <h3 style="font-family: var(--font-serif); font-size: 19px; letter-spacing: 0.05em">已保存的盘面</h3>
            <span class="form-hint">{{ loadingSaved ? '读取中…' : `${savedCharts.length} 张` }}</span>
          </div>
          <div v-if="savedCharts.length" class="list-stack">
            <div v-for="item in savedCharts" :key="item.id" class="list-row">
              <div class="list-row-main">
                <div class="list-row-title">{{ item.title }}</div>
                <div class="list-row-sub">{{ kindLabel(item.kind) }} · {{ formatDateTime(item.createdAt) }}</div>
              </div>
              <div style="display: flex; gap: 6px; flex-shrink: 0">
                <button type="button" class="btn btn-outline btn-sm" @click="loadSavedChart(item)">载入</button>
                <button type="button" class="btn btn-ghost btn-sm" @click="removeSaved(item.id)">删除</button>
              </div>
            </div>
          </div>
          <p v-else class="form-hint">还没有保存的盘面。排好盘后点击左侧「保存当前盘面到我的账号」。</p>
        </div>
      </section>
    </div>
  </div>
</template>