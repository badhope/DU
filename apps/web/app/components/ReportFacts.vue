<script setup lang="ts">
interface ChartFact {
  kind: string
  title: string
  summary: string
  fields: Record<string, string | number | string[]>
}

const props = defineProps<{ facts: ChartFact[] }>()

const baziFact = computed(() => props.facts.find((fact) => fact.kind === 'bazi') ?? null)
const ziweiFact = computed(() => props.facts.find((fact) => fact.kind === 'ziwei') ?? null)
const meihuaFact = computed(() => props.facts.find((fact) => fact.kind === 'meihua') ?? null)
const otherFacts = computed(() => props.facts.filter((fact) => !['bazi', 'ziwei', 'meihua'].includes(fact.kind)))

function fieldText(fact: ChartFact | null, key: string): string {
  if (!fact) return ''
  const value = fact.fields[key]
  if (Array.isArray(value)) return value.join('、')
  return value === undefined || value === null ? '' : String(value)
}
function fieldArray(fact: ChartFact | null, key: string): string[] {
  if (!fact) return []
  const value = fact.fields[key]
  return Array.isArray(value) ? value.map(String) : value === undefined || value === null ? [] : [String(value)]
}

/* ---------- 子平八字 ---------- */
const STEM_ELEMENT: Record<string, string> = {
  甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水',
}
const BRANCH_ELEMENT: Record<string, string> = {
  子: '水', 丑: '土', 寅: '木', 卯: '木', 辰: '土', 巳: '火', 午: '火', 未: '土', 申: '金', 酉: '金', 戌: '土', 亥: '水',
}
const ELEMENT_CLASS: Record<string, string> = { 木: 'el-mu', 火: 'el-huo', 土: 'el-tu', 金: 'el-jin', 水: 'el-shui' }
const WUXING_ORDER = ['金', '木', '水', '火', '土'] as const
const WUXING_CLASS: Record<string, string> = { 金: 'wx-jin', 木: 'wx-mu', 水: 'wx-shui', 火: 'wx-huo', 土: 'wx-tu' }

const baziPillars = computed(() => {
  const fact = baziFact.value
  if (!fact) return []
  return fieldArray(fact, 'pillars').map((item, index) => {
    const matched = /^(年柱|月柱|日柱|时柱)(.+)$/.exec(item)
    const label = matched?.[1] ?? `${item.slice(0, 1) || '柱'}柱`
    const value = matched?.[2] ?? item.slice(1)
    const chars = Array.from(value)
    return {
      label,
      day: label === '日柱' || index === 2,
      chars: chars.map((char, i) => ({
        char,
        element: i === 0 ? STEM_ELEMENT[char] ?? '' : BRANCH_ELEMENT[char] ?? '',
      })),
    }
  })
})
const baziWuxing = computed(() => {
  const list = fieldArray(baziFact.value, 'wuxing')
  return WUXING_ORDER.map((name) => {
    const raw = list.find((item) => item.startsWith(name)) ?? ''
    return { name, count: Number(raw.slice(1)) || 0 }
  })
})
const maxWuxing = computed(() => Math.max(1, ...baziWuxing.value.map((item) => item.count)))
const baziChips = computed(() => {
  const fact = baziFact.value
  if (!fact) return []
  const chips: Array<{ label: string; value: string }> = []
  const luckDirection = fieldText(fact, 'luckDirection')
  const luckStart = fieldText(fact, 'luckStart')
  const luckCurrent = fieldText(fact, 'luckCurrent')
  const liuNian = fieldText(fact, 'liuNian')
  if (luckDirection) chips.push({ label: '大运', value: luckDirection })
  if (luckStart) chips.push({ label: '起运', value: luckStart })
  if (luckCurrent) chips.push({ label: '当前大运', value: luckCurrent })
  if (liuNian) chips.push({ label: '流年', value: liuNian })
  return chips
})

/* ---------- 紫微斗数 ---------- */
const palacePositions = [
  { row: 4, col: 1 }, { row: 3, col: 1 }, { row: 2, col: 1 }, { row: 1, col: 1 },
  { row: 1, col: 2 }, { row: 1, col: 3 }, { row: 1, col: 4 }, { row: 2, col: 4 },
  { row: 3, col: 4 }, { row: 4, col: 4 }, { row: 4, col: 3 }, { row: 4, col: 2 },
]
function palaceStyle(index: number) {
  const pos = palacePositions[index] ?? { row: 1, col: 1 }
  return { gridRow: pos.row, gridColumn: pos.col }
}

const ziweiPalaces = computed(() => {
  const fact = ziweiFact.value
  if (!fact) return []
  const starMap = new Map<string, string[]>()
  for (const raw of fieldArray(fact, 'majorStars')) {
    const [palace, star] = raw.split(':')
    if (!palace || !star) continue
    const list = starMap.get(palace) ?? []
    list.push(star)
    starMap.set(palace, list)
  }
  const current = fieldText(fact, 'currentDecadal').split(/\s+/)[0] ?? ''
  const currentShort = current.replace(/宫$/, '')
  return fieldArray(fact, 'palaces').map((raw, index) => {
    const matched = /^(.+?)\((.+?)\)$/.exec(raw)
    const name = matched?.[1] ?? raw
    const branch = matched?.[2] ?? ''
    const isCurrent = Boolean(current) && (name === current || name === currentShort || `${name}宫` === current)
    return {
      name,
      branch,
      index,
      soul: name === '命宫',
      current: isCurrent,
      stars: (starMap.get(name) ?? []).slice(0, 2),
    }
  })
})
const ziweiCurrent = computed(() => fieldText(ziweiFact.value, 'currentDecadal'))

/* ---------- 梅花易数 ---------- */
const TRIGRAM_BY_NATURE: Record<string, { name: string; lines: number[]; symbol: string }> = {
  天: { name: '乾', lines: [1, 1, 1], symbol: '☰' },
  泽: { name: '兑', lines: [1, 1, 0], symbol: '☱' },
  火: { name: '离', lines: [1, 0, 1], symbol: '☲' },
  雷: { name: '震', lines: [1, 0, 0], symbol: '☳' },
  风: { name: '巽', lines: [0, 1, 1], symbol: '☴' },
  水: { name: '坎', lines: [0, 1, 0], symbol: '☵' },
  山: { name: '艮', lines: [0, 0, 1], symbol: '☶' },
  地: { name: '坤', lines: [0, 0, 0], symbol: '☷' },
}
const TRIGRAM_BY_NAME = Object.fromEntries(Object.values(TRIGRAM_BY_NATURE).map((item) => [item.name, item]))
const TRIGRAM_NATURE: Record<string, string> = {
  乾: '天', 兑: '泽', 离: '火', 震: '雷', 巽: '风', 坎: '水', 艮: '山', 坤: '地',
}
function trigramOf(token: string) {
  return TRIGRAM_BY_NATURE[token] ?? TRIGRAM_BY_NATURE[TRIGRAM_NATURE[token] ?? '']
}

function hexagramLines(name: string): number[] {
  const chars = Array.from(name)
  if (chars.length < 2) return []
  const upper = trigramOf(chars[0]!)
  // “兑为泽”这类卦名，上卦可能是卦名（兑/乾…），下卦取末字而非“为”字
  const lowerKey = chars.includes('为') ? chars[chars.length - 1]! : chars[1]!
  const lower = trigramOf(lowerKey)
  if (!upper || !lower) return []
  // 自下而上：下卦三爻 + 上卦三爻；渲染时再反转为自上而下
  return [...lower.lines, ...upper.lines]
}
function topDown(lines: number[]): number[] {
  return [...lines].reverse()
}

const meihuaMoving = computed(() => Number(fieldText(meihuaFact.value, 'moving')) || 0)
const meihuaCards = computed(() => {
  const fact = meihuaFact.value
  if (!fact) return []
  const defs = [
    { role: '本卦 · 当下', name: fieldText(fact, 'ben'), main: true },
    { role: '互卦 · 过程', name: fieldText(fact, 'hu'), main: false },
    { role: '变卦 · 趋势', name: fieldText(fact, 'bian'), main: false },
  ]
  const moving = meihuaMoving.value
  return defs.map((item) => ({
    ...item,
    lines: topDown(hexagramLines(item.name)),
    hint: item.main
      ? (moving ? `第 ${moving} 爻动 · 红线所指` : '六爻皆静')
      : item.role.startsWith('互卦')
        ? '取二至四、三至五爻'
        : '动爻翻转后的走向',
  }))
})
const tiSymbol = computed(() => TRIGRAM_BY_NAME[fieldText(meihuaFact.value, 'ti')]?.symbol ?? '')
const yongSymbol = computed(() => TRIGRAM_BY_NAME[fieldText(meihuaFact.value, 'yong')]?.symbol ?? '')

function isMovingLine(indexFromTop: number, total: number): boolean {
  return meihuaMoving.value > 0 && indexFromTop === total - meihuaMoving.value
}
</script>

<template>
  <div class="report-facts">
    <!-- 子平八字 -->
    <article v-if="baziFact" class="report-fact-card">
      <header class="report-fact-head">
        <div>
          <h3 class="report-fact-title">{{ kindLabel('bazi') }}</h3>
          <p class="report-fact-summary">{{ baziFact.summary }}</p>
        </div>
        <span class="tag tag-red">日主 {{ fieldText(baziFact, 'dayMaster') }}{{ fieldText(baziFact, 'dayMasterWuxing') }}</span>
      </header>

      <div class="bazi-grid">
        <article v-for="pillar in baziPillars" :key="pillar.label" class="pillar-card">
          <div class="pillar-head">{{ pillar.label }}</div>
          <div class="pillar-ganzhi" :class="{ day: pillar.day }">
            <span
              v-for="(item, i) in pillar.chars"
              :key="i"
              class="gz-char"
              :class="ELEMENT_CLASS[item.element]"
            >{{ item.char }}</span>
          </div>
          <div class="pillar-meta">
            <div v-for="(item, i) in pillar.chars" :key="i">
              <strong>{{ i === 0 ? '天干' : '地支' }}</strong>
              <span :class="ELEMENT_CLASS[item.element]">{{ item.element || '—' }}</span>
            </div>
          </div>
        </article>
      </div>

      <div class="wuxing-block">
        <div class="wuxing-head">
          <strong>五行分布</strong>
          <span class="form-hint">四柱干支综合计数，只看结构多少，不作吉凶断语</span>
        </div>
        <div v-for="item in baziWuxing" :key="item.name" class="wuxing-row">
          <span class="wuxing-label">{{ item.name }}</span>
          <div class="wuxing-track">
            <div class="wuxing-fill" :class="WUXING_CLASS[item.name]" :style="{ width: `${(item.count / maxWuxing) * 100}%` }" />
          </div>
          <span class="wuxing-count">{{ item.count }}</span>
        </div>
      </div>

      <div v-if="baziChips.length" class="bazi-summary report-fact-chips">
        <div v-for="chip in baziChips" :key="chip.label" class="bazi-badge">
          {{ chip.label }}<strong>{{ chip.value }}</strong>
        </div>
      </div>
    </article>

    <!-- 紫微斗数 -->
    <article v-if="ziweiFact" class="report-fact-card">
      <header class="report-fact-head">
        <div>
          <h3 class="report-fact-title">{{ kindLabel('ziwei') }}</h3>
          <p class="report-fact-summary">{{ ziweiFact.summary }}</p>
        </div>
        <span class="tag tag-jade">{{ fieldText(ziweiFact, 'fiveElementsClass') }}</span>
      </header>

      <div class="ziwei-meta report-ziwei-meta">
        <span>命主 <strong>{{ fieldText(ziweiFact, 'soul') }}</strong></span>
        <span>身主 <strong>{{ fieldText(ziweiFact, 'body') }}</strong></span>
        <span v-if="ziweiCurrent">当前大限 <strong>{{ ziweiCurrent }}</strong></span>
      </div>

      <div class="ziwei-board">
        <article
          v-for="palace in ziweiPalaces"
          :key="palace.name + palace.index"
          class="palace-cell"
          :class="{ soul: palace.soul, 'current-decadal': palace.current }"
          :style="palaceStyle(palace.index)"
        >
          <div class="palace-top">
            <span class="palace-name">{{ palace.name }}</span>
            <span class="palace-gz">{{ palace.branch }}</span>
          </div>
          <div v-if="palace.stars.length" class="palace-stars">
            <span v-for="star in palace.stars" :key="star" class="star major">{{ star }}</span>
          </div>
          <div v-if="palace.current" class="palace-decadal" style="color: var(--gold)">当前大限</div>
        </article>

        <div class="palace-center">
          <span class="center-title">{{ fieldText(ziweiFact, 'soul') }} · {{ fieldText(ziweiFact, 'body') }}</span>
          <span class="center-sub">{{ fieldText(ziweiFact, 'fiveElementsClass') }}</span>
          <div class="center-tags">
            <span class="tag tag-red">命主 {{ fieldText(ziweiFact, 'soul') }}</span>
            <span class="tag tag-jade">身主 {{ fieldText(ziweiFact, 'body') }}</span>
          </div>
          <span class="center-sub">红框为命宫，金线为当前大限；星曜只列主星，完整十二宫可去排盘工作台细看。</span>
        </div>
      </div>
      <p class="report-fact-footnote">十二宫按传统盘位排布，手机上会自动转为两列，方便顺着看。</p>
    </article>

    <!-- 梅花易数 -->
    <article v-if="meihuaFact" class="report-fact-card report-fact-card--wide">
      <header class="report-fact-head">
        <div>
          <h3 class="report-fact-title">{{ kindLabel('meihua') }}</h3>
          <p class="report-fact-summary">{{ meihuaFact.summary }}</p>
        </div>
        <span class="tag tag-gold">{{ fieldText(meihuaFact, 'relation') }}</span>
      </header>

      <div class="meihua-gua-row">
        <article v-for="card in meihuaCards" :key="card.role" class="gua-card" :class="{ main: card.main }">
          <div class="gua-role">{{ card.role }}</div>
          <div class="gua-name">{{ card.name }}</div>
          <div v-if="card.lines.length" class="gua-lines" aria-hidden="true">
            <div
              v-for="(line, idx) in card.lines"
              :key="idx"
              class="gua-line"
              :class="{ yin: line === 0, moving: card.main && isMovingLine(idx, card.lines.length) }"
            />
          </div>
          <p class="form-hint" style="margin-top: 10px">
            {{ card.hint }}
          </p>
        </article>
      </div>

      <div class="meihua-facts report-meihua-facts">
        <div class="meihua-fact">
          <dt>体卦 · 主</dt>
          <dd>{{ tiSymbol }} {{ fieldText(meihuaFact, 'ti') }}</dd>
        </div>
        <div class="meihua-fact">
          <dt>用卦 · 客</dt>
          <dd>{{ yongSymbol }} {{ fieldText(meihuaFact, 'yong') }}</dd>
        </div>
        <div class="meihua-fact">
          <dt>体用关系</dt>
          <dd>{{ fieldText(meihuaFact, 'relation') }}</dd>
        </div>
        <div class="meihua-fact">
          <dt>起卦数</dt>
          <dd>{{ fieldText(meihuaFact, 'numbers') }}</dd>
        </div>
      </div>
      <p class="report-fact-footnote">本卦看当下，互卦看过程，变卦看趋势；红线为动爻。卦象只描述结构，不替代现实判断。</p>
    </article>

    <!-- 其他事实兜底 -->
    <article v-for="fact in otherFacts" :key="fact.kind" class="report-fact-card">
      <header class="report-fact-head">
        <div>
          <h3 class="report-fact-title">{{ kindLabel(fact.kind) }}</h3>
          <p class="report-fact-summary">{{ fact.summary }}</p>
        </div>
      </header>
      <dl class="fact-fields">
        <div v-for="(value, key) in fact.fields" :key="key" class="fact-field">
          <dt>{{ fieldLabel(String(key)) }}</dt>
          <dd>{{ factValueText(value) }}</dd>
        </div>
      </dl>
    </article>
  </div>
</template>
