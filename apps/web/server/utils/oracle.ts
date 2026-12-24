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
  bihe: '卦中体用比和，气机相扶。今日宜借人借势、顺势而行，不必一人扛尽。',
  yongShengTi: '卦中外部来生，气机向己。该递出的作品、该开口的请求，今日宜主动。',
  tiKeYong: '卦中我能克事，气在手则。但忌逆水硬撑，把难题拆小，反更省力。',
  tiShengYong: '卦中我生外物，气易外泄。今日先护住自己的时辰与边界，莫把心力给尽。',
  yongKeTi: '卦中外压克身，气机偏紧。今日宜守、宜补、宜留退路，不必急着落子。',
}

export const ORACLE_SIGNS: OracleSign[] = [
  {
    no: 1,
    title: "春水初生",
    glyph: "春",
    level: "上吉",
    poem: ["春水初生岸，微风不费催。", "事从轻处起，心向明处开。"],
    reading:
      "春水初生，不待风催。事可从微处起：先落一小步，气机自会接续。莫急求大成，也莫以他人疾行乱己步。",
    yi: ["起一件搁置已久的小事", "把计划缩到明日可成", "与可信之人叙一盏茶"],
    ji: ["一日排满诸事", "以他人进度吓自己"],
  },
  {
    no: 2,
    title: "云开见月",
    glyph: "月",
    level: "上吉",
    poem: ["云散月自来，不须问几更。", "手边灯已亮，先照眼前程。"],
    reading:
      "云散月自来，不必问更漏。眼前已有一事可做，先把它做稳，迷雾会在行路中散开。忌反复推演最坏之局，忌在信息未明时仓促定论。",
    yi: ["理清眼前最小一步", "把纠结写成当月可行之事", "为自己定一个期限"],
    ji: ["反复推演最坏结局", "信息未足便下定论"],
  },
  {
    no: 3,
    title: "松风入袖",
    glyph: "松",
    level: "中吉",
    poem: ["松风过山岗，行囊莫太满。", "留一分从容，好过九分赶。"],
    reading:
      "松风过岗，行囊不必太满。此签主“减”：放下一件可去可不去的应酬、任务或解释，心间自会腾出位置给真正要紧之事。",
    yi: ["推掉一件可有可无的安排", "清理案头与待办", "慢下来把一事做完整"],
    ji: ["同时开太多窗口", "把忙碌当作精进"],
  },
  {
    no: 4,
    title: "石上清泉",
    glyph: "泉",
    level: "中吉",
    poem: ["泉从石罅出，细细却能长。", "难处留余地，回身路更宽。"],
    reading:
      "泉自石隙出，细而能长。看似卡住之处，其实藏一条细路。莫硬碰硬；换一个说法、把条件讲明，局面便会松动。",
    yi: ["把难题拆成三步", "换一种说法再谈一次", "为自己留一条备选路"],
    ji: ["一句定输赢", "气头上落子"],
  },
  {
    no: 5,
    title: "灯下书声",
    glyph: "灯",
    level: "上吉",
    poem: ["一灯照旧卷，字里有微光。", "今日多读页，明朝不慌张。"],
    reading:
      "一灯照旧卷，字里有微光。此签主“积”：今日所读、所学、所练，未必立刻兑现，却会在他日托住你。",
    yi: ["读二十页书或一节教程", "把不懂之处记下", "完成一次小而完整的练习"],
    ji: ["只收藏不消化", "以学习之名逃避行动"],
  },
  {
    no: 6,
    title: "雁过长空",
    glyph: "雁",
    level: "平签",
    poem: ["雁去不留影，天高各自飞。", "有些事不问，反而心里明。"],
    reading:
      "雁去不留影，天高各自飞。不是所有关系都要问一个究竟。今日宜收心：少问一句“为何”，多看对方实际所行。",
    yi: ["看事实，不猜心", "把注意力放回自己的安排", "给一事留出时间"],
    ji: ["反复翻旧日言语", "向不在意你的人讨解释"],
  },
  {
    no: 7,
    title: "小舟系柳",
    glyph: "舟",
    level: "蓄势",
    poem: ["小舟系柳岸，不是不肯行。", "等一阵顺风，也等心定。"],
    reading:
      "小舟系柳，不是不肯行，是等风、也等心定。条件未熟时，先补桨、系稳舟；待风向明朗再走，胜过此刻硬撑。",
    yi: ["补齐一个欠缺的条件", "歇好再定", "备一份后手之策"],
    ji: ["因焦躁而盲动", "把等待拖成无期"],
  },
  {
    no: 8,
    title: "竹影扫阶",
    glyph: "竹",
    level: "平签",
    poem: ["竹影扫阶去，尘尘自不惊。", "少答一句嘴，多留三分情。"],
    reading:
      "竹影扫阶，尘尘自不惊。今日人际之课，在一个“省”字：不必句句回应，也不必事事证明自己有理。省下气力，留给值得之人。",
    yi: ["先听完再开口", "把争执改日再谈", "与舒服的人吃一顿饭"],
    ji: ["在群里争对错", "把一时气话当真"],
  },
  {
    no: 9,
    title: "石榴结实",
    glyph: "榴",
    level: "中吉",
    poem: ["花开不必夸，结子自然沉。", "慢慢做一事，日后再看人。"],
    reading:
      "花开不必夸，结子自然沉。此签主“实”：成果在看不见处累积。今日宜坐得住，把一件寻常事做扎实；不必急着示人，时间会替你留证。",
    yi: ["重复一次基本功", "把一件作品再改好一点", "记下今日所成"],
    ji: ["急着证明自己", "因一时无掌声便弃"],
  },
  {
    no: 10,
    title: "归燕寻梁",
    glyph: "燕",
    level: "中吉",
    poem: ["旧燕回旧梁，认得旧时檐。", "若问归何处，心安便是家。"],
    reading:
      "旧燕回旧梁，认得旧时檐。熟悉之处有暖意，也有旧习。今日宜分辨：你念的是那个人，还是当时那份安稳？",
    yi: ["问候一位久未联系的故人", "回到让自己放松的日常", "问问此刻真正所需"],
    ji: ["只凭旧忆落子", "为合群委屈边界"],
  },
  {
    no: 11,
    title: "秋山晚照",
    glyph: "秋",
    level: "平签",
    poem: ["晚照落秋山，万般皆有色。", "不必追日头，先把今日惜。"],
    reading:
      "晚照落秋山，万般皆有色。不必追日头，先把今日收好。慢一点无妨，歇一程再出发，也不算迟。",
    yi: ["认真吃一顿饭", "把今日进度收个尾", "出门走十分钟"],
    ji: ["以今日之懒责备自己", "把休息当作虚度"],
  },
  {
    no: 12,
    title: "雪里梅枝",
    glyph: "梅",
    level: "上吉",
    poem: ["雪压梅枝低，香从寒处来。", "熬过这一阵，春色自登台。"],
    reading:
      "雪压梅枝低，香自寒中来。此签主“熬”：冷时不必疑己，先护住火种、先撑住。你正历之事，会化作日后的底气。",
    yi: ["把目标化到每日一个小动作", "找一个能说话的人", "守一件对的事"],
    ji: ["最难时全盘否定自己", "硬撑却不求助"],
  },
  {
    no: 13,
    title: "江心月白",
    glyph: "月",
    level: "平签",
    poem: ["月在江心里，风来影自摇。", "莫将一时浪，认作整片潮。"],
    reading:
      "月在江心，风来影自摇。情绪如水面月影，会晃，月却不曾丢。今日莫以一时之感，断整段人生。",
    yi: ["把心绪写下来再看", "等一个时辰再回复", "做一件让自己安定的小事"],
    ji: ["把一时低潮当永远", "冲动之下删人或绝交"],
  },
  {
    no: 14,
    title: "古井无波",
    glyph: "井",
    level: "蓄势",
    poem: ["古井深无波，静处见天光。", "少听外头话，先问自心房。"],
    reading:
      "古井深而无波，静处自见天光。外头声音太多，答案未必在热闹里。今日宜关一点噪音，写写你真正想要什么、怕什么、能承担什么。",
    yi: ["留半小时独处", "写下三个真实念头", "少看一会儿比较之言"],
    ji: ["拿别人的答案交卷", "在喧闹里定大事"],
  },
  {
    no: 15,
    title: "新泥种豆",
    glyph: "豆",
    level: "中吉",
    poem: ["豆种新泥里，露头不用催。", "该你做的事，做完自然来。"],
    reading:
      "豆种新泥，露头不必催。种下便许它慢慢长。今日不必反复扒土看进度，把该浇的水浇好，然后去过自己的日子。",
    yi: ["按计划做完一件小事", "给成果留一点时日", "记下一个长远之愿"],
    ji: ["一日十次查看进度", "刚播种便怨无收成"],
  },
  {
    no: 16,
    title: "远岫含烟",
    glyph: "岫",
    level: "平签",
    poem: ["远山含薄雾，不急着看清。", "先走眼前路，一程再一程。"],
    reading:
      "远山含薄雾，不必急着看清。未来未明时，莫强把全局想尽；先把下一步走到看得见处，雾会随你前行而散。",
    yi: ["只定下一步", "问清一个关键消息", "把今日过稳"],
    ji: ["一次把五年想死", "因看不清便原地不动"],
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
  career: '论前程，问的不只是“成不成”，还要看三样：势在不在、约清不清、你肯不肯以时日换它。',
  study: '论学业，贵在“积学如积薪”。不必临门抱佛脚，把不会之处一一找出，日日添一把柴。',
  love: '论缘分，最忌以心猜心。看对方实际所行，也看自己在这段关系里是否被好好安放。',
  inspire: '论创作，先取一抔土、塑一尊小像；有了可看之形，再借他人目光修它。',
  general: '论日常，先把散出去的神收回眼前；手边能做的小事做掉，雾自会随步散开。',
}

const THEME_STEPS: Record<OracleThemeId, string> = {
  career: '把机会的条件、代价与退路写在纸上',
  study: '把任务折成今日可了的一小块',
  love: '把想说的话炼成三句，择时开口',
  inspire: '先捏出一版可示人的小样',
  general: '把心神收回今天能做的一件小事',
}

const INTENT_STEPS: Record<OracleIntent, string> = {
  decision: '先试三日，可进可退，再定去留。',
  trend: '记下一周内三个关键征兆，以事实校准卦意。',
  timing: '定一个观察之期，期至则按预备之策行事。',
  method: '化作三步，今日只行第一步。',
  emotion: '先把心绪落纸，候一个时辰，再回话、再落子。',
  general: '先做五分钟，让今日的气先动起来。',
}

const RELATION_BRIDGES: Record<string, string> = {
  bihe: '卦中体用比和，气机相扶；此事不必孤军深入，借人、借势、借东风，皆胜独行。',
  yongShengTi: '卦中用生体，外缘来助；该开口时开口，该递帖时递帖，莫把机缘藏成旧物。',
  tiKeYong: '卦中体克用，你能掌舵，却忌逆水硬撑；把大山削成碎石，一步一步搬。',
  tiShengYong: '卦中体生用，心火易泄；先护住自己的灯，再去照别人，莫把气力散尽。',
  yongKeTi: '卦中用克体，外压如山；先固门户、留退路，未看清前不必急着落子。',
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
      ? `签落「${sign.title}」，气机所示：${stance}。此签不替你断去留，只把势与约摆在眼前。`
      : analysis.intent === 'trend'
        ? `签落「${sign.title}」，卦气所示：${stance}。走势不是铁口直断，关键看接下来几个转折。`
        : analysis.intent === 'timing'
          ? `签落「${sign.title}」，论时运：${stance}。`
          : analysis.intent === 'method'
            ? `签落「${sign.title}」，破局之法：${stance}。`
            : analysis.intent === 'emotion'
              ? `签落「${sign.title}」，先安心象：${stance}。`
              : `签落「${sign.title}」，无言问事，便取此刻气象：${stance}。`
  const echo = question
    ? `心中所问：「${clipQuestion(question)}」`
    : `此次未落一字，便按「${THEME_LABELS[analysis.theme]}」取象。`
  return {
    theme: analysis.theme,
    themeLabel: THEME_LABELS[analysis.theme],
    intent: analysis.intent,
    intentLabel: analysis.intentLabel,
    stance,
    echo,
    reading: `${opener}${THEME_ADVICE[analysis.theme]}${RELATION_BRIDGES[relationKey] ?? RELATION_BRIDGES.bihe!}`,
    nextStep: `${THEME_STEPS[analysis.theme]}；${INTENT_STEPS[analysis.intent]}`,
    note: '此解按问题之意与签象拼成，仅供娱乐与自省，不作吉凶断语，亦不代你落子。',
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
