import { calculateMeihuaByNumbers, type Cast } from '@augur/core'
import { ORACLE_THEMES, type OracleThemeId } from '@augur/shared'

export type OracleLevel = '上吉' | '中吉' | '平签' | '蓄势'
export type OracleIntent = 'decision' | 'trend' | 'timing' | 'method' | 'emotion' | 'general'

export interface OracleInsight {
  theme: OracleThemeId
  themeLabel: string
  intent: OracleIntent
  intentLabel: string
  stance: string
  echo: string
  reading: string
  nextStep: string
  note: string
}

export interface OracleSign {
  no: number
  title: string
  glyph: string
  level: OracleLevel
  poem: string[]
  reading: string
  yi: string[]
  ji: string[]
}

const ORACLE_RELATION_HINTS: Record<string, string> = {
  bihe: '体用比和，气机相扶；借势而行，不必独撑。',
  yongShengTi: '用生体，外缘来助；该开口时，莫藏。',
  tiKeYong: '体克用，你能掌舵；忌硬撑，拆小而行。',
  tiShengYong: '体生用，心火易泄；先护己灯，再照人。',
  yongKeTi: '用克体，外压如山；先守门户，再图进。',
}

export const ORACLE_SIGNS: OracleSign[] = [
  {
    no: 1,
    title: "春水初生",
    glyph: "春",
    level: "上吉",
    poem: ["春水初生岸，微风不费催。", "事从轻处起，心向明处开。"],
    reading:
      "春水初生，不待风催。事从微处起，先落一步，气机自续。",
    yi: ["起一件搁置小事", "把计划缩到明日"],
    ji: ["一日排满", "以他人进度吓自己"],
  },
  {
    no: 2,
    title: "云开见月",
    glyph: "月",
    level: "上吉",
    poem: ["云散月自来，不须问几更。", "手边灯已亮，先照眼前程。"],
    reading:
      "云散月来，不必问更漏。先稳眼前一事，雾自随步散。",
    yi: ["理清眼前一步", "把纠结写成一件小事"],
    ji: ["反复推演最坏", "未明便下定论"],
  },
  {
    no: 3,
    title: "松风入袖",
    glyph: "松",
    level: "中吉",
    poem: ["松风过山岗，行囊莫太满。", "留一分从容，好过九分赶。"],
    reading:
      "松风过岗，行囊莫满。此签主“减”，放下一件，心自腾出位置。",
    yi: ["推掉一件可有可无", "清理案头与待办"],
    ji: ["同时开太多窗口", "把忙碌当精进"],
  },
  {
    no: 4,
    title: "石上清泉",
    glyph: "泉",
    level: "中吉",
    poem: ["泉从石罅出，细细却能长。", "难处留余地，回身路更宽。"],
    reading:
      "泉自石隙出，细而能长。莫硬碰，换一说法，局自松。",
    yi: ["难题拆成三步", "换个说法再谈"],
    ji: ["一句定输赢", "气头上落子"],
  },
  {
    no: 5,
    title: "灯下书声",
    glyph: "灯",
    level: "上吉",
    poem: ["一灯照旧卷，字里有微光。", "今日多读页，明朝不慌张。"],
    reading:
      "一灯照旧卷，字里有微光。今日所积，他日自托住你。",
    yi: ["读二十页书", "把不懂处记下"],
    ji: ["只收藏不消化", "以学习逃避行动"],
  },
  {
    no: 6,
    title: "雁过长空",
    glyph: "雁",
    level: "平签",
    poem: ["雁去不留影，天高各自飞。", "有些事不问，反而心里明。"],
    reading:
      "雁去不留影。不是所有事都要究竟，收心，看其所行。",
    yi: ["看事实，不猜心", "把心收回眼前"],
    ji: ["反复翻旧账", "向无意者讨说法"],
  },
  {
    no: 7,
    title: "小舟系柳",
    glyph: "舟",
    level: "蓄势",
    poem: ["小舟系柳岸，不是不肯行。", "等一阵顺风，也等心定。"],
    reading:
      "小舟系柳，不是不行，是等风、也等心定。",
    yi: ["补齐一个条件", "歇好再定"],
    ji: ["因焦躁盲动", "把等待拖成无期"],
  },
  {
    no: 8,
    title: "竹影扫阶",
    glyph: "竹",
    level: "平签",
    poem: ["竹影扫阶去，尘尘自不惊。", "少答一句嘴，多留三分情。"],
    reading:
      "竹影扫阶，尘尘不惊。今日人际，贵在一个“省”字。",
    yi: ["先听完再开口", "争执改日再谈"],
    ji: ["在群里争对错", "把气话当真"],
  },
  {
    no: 9,
    title: "石榴结实",
    glyph: "榴",
    level: "中吉",
    poem: ["花开不必夸，结子自然沉。", "慢慢做一事，日后再看人。"],
    reading:
      "花开不必夸，结子自然沉。坐得住，把寻常事做实。",
    yi: ["重复一次基本功", "把作品再改一点"],
    ji: ["急着证明自己", "因无掌声便弃"],
  },
  {
    no: 10,
    title: "归燕寻梁",
    glyph: "燕",
    level: "中吉",
    poem: ["旧燕回旧梁，认得旧时檐。", "若问归何处，心安便是家。"],
    reading:
      "旧燕回旧梁，有暖也有旧习。且问：念的是人，还是安稳？",
    yi: ["问候一位故人", "回到放松日常"],
    ji: ["只凭旧忆落子", "为合群委屈边界"],
  },
  {
    no: 11,
    title: "秋山晚照",
    glyph: "秋",
    level: "平签",
    poem: ["晚照落秋山，万般皆有色。", "不必追日头，先把今日惜。"],
    reading:
      "晚照落秋山，不必追日头。先把今日收好，慢一点无妨。",
    yi: ["认真吃一顿饭", "把今日收个尾"],
    ji: ["以懒责备自己", "把休息当虚度"],
  },
  {
    no: 12,
    title: "雪里梅枝",
    glyph: "梅",
    level: "上吉",
    poem: ["雪压梅枝低，香从寒处来。", "熬过这一阵，春色自登台。"],
    reading:
      "雪压梅枝低，香自寒中来。护住火种，静待春信。",
    yi: ["每日只做一小步", "找一个能说话的人"],
    ji: ["最难时否定自己", "硬撑不求助"],
  },
  {
    no: 13,
    title: "江心月白",
    glyph: "月",
    level: "平签",
    poem: ["月在江心里，风来影自摇。", "莫将一时浪，认作整片潮。"],
    reading:
      "月在江心，风来影自摇。莫以一时浪，认作整片潮。",
    yi: ["把心绪写下来", "等一个时辰再回"],
    ji: ["把低潮当永远", "冲动删人或绝交"],
  },
  {
    no: 14,
    title: "古井无波",
    glyph: "井",
    level: "蓄势",
    poem: ["古井深无波，静处见天光。", "少听外头话，先问自心房。"],
    reading:
      "古井无波，静处见天光。少听外声，先问本心。",
    yi: ["留半小时独处", "写下三个真念头"],
    ji: ["拿别人的答案交卷", "在喧闹里定大事"],
  },
  {
    no: 15,
    title: "新泥种豆",
    glyph: "豆",
    level: "中吉",
    poem: ["豆种新泥里，露头不用催。", "该你做的事，做完自然来。"],
    reading:
      "豆种新泥，露头不催。把水浇好，余下交给时日。",
    yi: ["按计划做完一件", "给成果留点时日"],
    ji: ["一日十次看进度", "刚播种便怨无收"],
  },
  {
    no: 16,
    title: "远岫含烟",
    glyph: "岫",
    level: "平签",
    poem: ["远山含薄雾，不急着看清。", "先走眼前路，一程再一程。"],
    reading:
      "远山含雾，不必看清。先走眼前一步，雾自随行而散。",
    yi: ["只定下一步", "问清一个关键消息"],
    ji: ["一次想尽五年", "因看不清便不动"],
  },
]

const THEME_LABELS = Object.fromEntries(ORACLE_THEMES.map((item) => [item.value, item.label])) as Record<
  OracleThemeId,
  string
>

const INTENT_LABELS: Record<OracleIntent, string> = {
  decision: '去留',
  trend: '气运',
  timing: '时运',
  method: '破局',
  emotion: '心象',
  general: '随缘',
}

/*
 * 签文本身不预知问题，但“哪一支签被摇出来”应当与主题、问法有相关性。
 * 这里用标签先圈定候选签池，再由同一套种子哈希在池内落签，避免问感情却抽到纯学业签。
 */
const SIGN_TAGS: Record<number, { themes: OracleThemeId[]; intents: OracleIntent[] }> = {
  1: { themes: ['career', 'study', 'inspire'], intents: ['decision', 'method'] },
  2: { themes: ['career', 'study', 'inspire'], intents: ['decision', 'trend', 'method'] },
  3: { themes: ['career', 'inspire'], intents: ['decision', 'method', 'emotion'] },
  4: { themes: ['career', 'love', 'study'], intents: ['decision', 'method', 'trend'] },
  5: { themes: ['study', 'career'], intents: ['method', 'trend', 'timing'] },
  6: { themes: ['love', 'general'], intents: ['decision', 'emotion', 'trend'] },
  7: { themes: ['career', 'study', 'love'], intents: ['decision', 'timing', 'trend', 'emotion'] },
  8: { themes: ['love', 'career'], intents: ['decision', 'method', 'emotion'] },
  9: { themes: ['study', 'career', 'inspire'], intents: ['method', 'trend', 'timing'] },
  10: { themes: ['love', 'general'], intents: ['decision', 'method', 'emotion'] },
  11: { themes: ['general', 'inspire', 'study'], intents: ['emotion', 'method'] },
  12: { themes: ['study', 'career'], intents: ['decision', 'trend', 'timing', 'emotion'] },
  13: { themes: ['love', 'general'], intents: ['decision', 'trend', 'emotion'] },
  14: { themes: ['general', 'inspire', 'study'], intents: ['decision', 'method', 'emotion'] },
  15: { themes: ['career', 'study', 'love', 'inspire'], intents: ['method', 'trend', 'timing'] },
  16: { themes: ['career', 'study', 'inspire'], intents: ['decision', 'timing', 'method'] },
}

const THEME_RULES: Array<{ theme: OracleThemeId; pattern: RegExp }> = [
  { theme: 'career', pattern: /工作|上班|职场|面试|offer|简历|跳槽|升职|加薪|老板|同事|项目|创业|实习|合同|客户|公司|事业|前途|就业|转正|录用/i },
  { theme: 'study', pattern: /考试|考研|考公|考编|学习|复习|论文|毕设|毕业|成绩|保研|留学|上课|老师|专业|作业|答辩|证书|四级|六级|雅思|托福/ },
  { theme: 'love', pattern: /感情|恋爱|喜欢|对象|男朋友|女朋友|男友|女友|前任|分手|复合|结婚|暧昧|相亲|暗恋|告白|关系|相处|异地/ },
  { theme: 'inspire', pattern: /灵感|创意|写作|设计|创作|视频|文章|作品|点子|选题|脚本|音乐|博主|自媒体|策划/ },
]

const INTENT_RULES: Array<{ intent: OracleIntent; pattern: RegExp }> = [
  { intent: 'decision', pattern: /要不要|该不该|是不是应该|值不值得|选哪|哪个好|还是|接不接|换不换|去不去|留不留|分不分|买不买|继续吗|放弃吗/ },
  { intent: 'timing', pattern: /什么时候|何时|多久|等多久|来得及|现在.*适合|还来得及|什么时候能/ },
  { intent: 'method', pattern: /怎么|如何|怎样|怎么办|从哪|怎样才|有什么办法/ },
  { intent: 'trend', pattern: /会不会|能不能|有没有可能|可不可以|能成|能过|能拿到|前景|结果|发展/ },
  { intent: 'emotion', pattern: /难受|焦虑|迷茫|害怕|担心|好累|累了|伤心|放不下|纠结|失眠|难过|烦/ },
]

const STANCE_BY_INTENT: Record<OracleIntent, Record<OracleLevel, string>> = {
  decision: {
    上吉: '可渡，宜轻舟试水',
    中吉: '可行，先约法三章',
    平签: '且缓，待云开月明',
    蓄势: '先蓄势，未可轻发',
  },
  trend: {
    上吉: '气机向上，可借势而行',
    中吉: '稳中见升，贵在持守',
    平签: '风平浪未起，静观其变',
    蓄势: '龙潜于渊，蓄力待时',
  },
  timing: {
    上吉: '此时可行，趁风起舟',
    中吉: '火候将熟，再添一分',
    平签: '时辰未到，且候一候',
    蓄势: '风未起，先整帆',
  },
  method: {
    上吉: '路在眼前，轻身而行',
    中吉: '换个门径，先通一语',
    平签: '删繁就简，只取一枢',
    蓄势: '先问本心，再寻去路',
  },
  emotion: {
    上吉: '心灯已明，可放宽怀',
    中吉: '云重月隐，慢行自散',
    平签: '莫逐浪头，先定心神',
    蓄势: '藏气于渊，先安身心',
  },
  general: {
    上吉: '顺风扬帆，顺势而行',
    中吉: '守中致和，稳步向前',
    平签: '淡云微月，照常而行',
    蓄势: '古井无波，先蓄其力',
  },
}

const THEME_ADVICE: Record<OracleThemeId, string> = {
  career: '论前程，先看势在不在、约清不清、你肯不肯以时日换它。',
  study: '论学业，贵在积薪。找不会处，日日添柴。',
  love: '论缘分，忌以心猜心。看其所行，也看己心是否安稳。',
  inspire: '论创作，先塑一版小样，再借他人目光修它。',
  general: '论日常，把散出去的神收回眼前，先做手边小事。',
}

const THEME_STEPS: Record<OracleThemeId, string> = {
  career: '把条件、代价与退路写下',
  study: '把任务折成今日一小块',
  love: '把想说的话炼成三句',
  inspire: '先捏一版小样',
  general: '把心神收回眼前',
}

const INTENT_STEPS: Record<OracleIntent, string> = {
  decision: '先试三日，再定去留。',
  trend: '记下三个征兆，静观其变。',
  timing: '定一个观察之期，候时而动。',
  method: '化作三步，今日只行第一步。',
  emotion: '心绪落纸，候一个时辰再应。',
  general: '先做五分钟，让气先动。',
}

const RELATION_BRIDGES: Record<string, string> = {
  bihe: '体用比和，气机相扶；借势而行，不必独撑。',
  yongShengTi: '用生体，外缘来助；该开口时，莫藏。',
  tiKeYong: '体克用，你能掌舵；忌硬撑，拆小而行。',
  tiShengYong: '体生用，心火易泄；先护己灯，再照人。',
  yongKeTi: '用克体，外压如山；先守门户，再图进。',
}

function normalizeTheme(value: string): OracleThemeId {
  return (ORACLE_THEMES.some((item) => item.value === value) ? value : 'general') as OracleThemeId
}

export function analyzeOracleQuestion(theme: string, question?: string) {
  const q = question?.trim() ?? ''
  let resolvedTheme = normalizeTheme(theme)
  if (resolvedTheme === 'general' && q) {
    const matched = THEME_RULES.find((item) => item.pattern.test(q))
    if (matched) resolvedTheme = matched.theme
  }
  let intent: OracleIntent = 'general'
  if (q) {
    const matched = INTENT_RULES.find((item) => item.pattern.test(q))
    if (matched) intent = matched.intent
  }
  return { theme: resolvedTheme, intent, intentLabel: INTENT_LABELS[intent], hasQuestion: Boolean(q) }
}

function clipQuestion(question: string): string {
  return question.length > 36 ? `${question.slice(0, 36)}…` : question
}

function pickSign(theme: OracleThemeId, intent: OracleIntent, hasQuestion: boolean, selector: number): OracleSign {
  let pool = ORACLE_SIGNS
  if (hasQuestion) {
    if (theme !== 'general') {
      const byTheme = pool.filter((item) => SIGN_TAGS[item.no]?.themes.includes(theme))
      if (byTheme.length) pool = byTheme
    }
    if (intent !== 'general') {
      const byIntent = pool.filter((item) => SIGN_TAGS[item.no]?.intents.includes(intent))
      if (byIntent.length) pool = byIntent
    }
  }
  return pool[selector % pool.length]!
}

function buildInsight(args: {
  sign: OracleSign
  question?: string
  analysis: ReturnType<typeof analyzeOracleQuestion>
  relationKey: string
}): OracleInsight {
  const { sign, question, analysis, relationKey } = args
  const stance = STANCE_BY_INTENT[analysis.intent][sign.level]
  const opener =
    analysis.intent === 'decision'
      ? `签落「${sign.title}」，气机所示：${stance}。`
      : analysis.intent === 'trend'
        ? `签落「${sign.title}」，卦气所示：${stance}。`
        : analysis.intent === 'timing'
          ? `签落「${sign.title}」，时运所示：${stance}。`
          : analysis.intent === 'method'
            ? `签落「${sign.title}」，破局之法：${stance}。`
            : analysis.intent === 'emotion'
              ? `签落「${sign.title}」，心象所示：${stance}。`
              : `签落「${sign.title}」，此刻气象：${stance}。`
  const echo = question
    ? `心中所问：「${clipQuestion(question)}」`
    : `未落一字，且看「${THEME_LABELS[analysis.theme]}」。`
  return {
    theme: analysis.theme,
    themeLabel: THEME_LABELS[analysis.theme],
    intent: analysis.intent,
    intentLabel: analysis.intentLabel,
    stance,
    echo,
    reading: `${opener}${THEME_ADVICE[analysis.theme]}`,
    nextStep: `${THEME_STEPS[analysis.theme]}；${INTENT_STEPS[analysis.intent]}`,
    note: '此解仅供娱乐与自省，不作吉凶断语。',
  }
}

function textHash(input: string): number {
  let h = 2166136261
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export interface OracleDrawInput {
  seed: number
  theme: string
  question?: string
  at?: Date
}

export async function drawOracle(input: OracleDrawInput) {
  const analysis = analyzeOracleQuestion(input.theme, input.question)
  const mixed = (input.seed ^ textHash(`${analysis.theme}|${input.question ?? ''}`)) >>> 0
  const a = (mixed % 97) + 1
  const b = (Math.floor(mixed / 97) + (mixed % 89)) % 89 + 1
  const selector = (mixed + Math.imul(a, 17) + Math.imul(b, 29)) >>> 0
  const sign = pickSign(analysis.theme, analysis.intent, analysis.hasQuestion, selector)
  const at = input.at ?? new Date()
  const result = await calculateMeihuaByNumbers(a, b, at)
  if ('error' in result) return { error: result.error }
  const cast: Cast = result.cast
  const insight = buildInsight({
    sign,
    ...(input.question ? { question: input.question } : {}),
    analysis,
    relationKey: cast.relation,
  })
  return {
    sign,
    hexagram: {
      ben: cast.ben.name,
      hu: cast.hu.name,
      bian: cast.bian.name,
      moving: cast.moving,
      ti: cast.ti.name,
      yong: cast.yong.name,
      relation: result.fact.fields.relation ?? '',
      relationKey: cast.relation,
      lines: cast.lines,
      numbers: [a, b],
      total: cast.total,
      lunar: result.fact.fields.lunar ?? '',
    },
    relationHint: ORACLE_RELATION_HINTS[cast.relation] ?? ORACLE_RELATION_HINTS.bihe!,
    insight,
    drawnAt: at.toISOString(),
  }
}
