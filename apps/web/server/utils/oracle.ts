import { calculateMeihuaByNumbers, type Cast } from '@augur/core'

export type OracleLevel = '上吉' | '中吉' | '平签' | '蓄势'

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
  bihe: '体用比和：今天更适合合作与顺势，不必一个人扛完。',
  yongShengTi: '用生体：外部条件偏向你，适合主动递出作品或请求反馈。',
  tiKeYong: '体克用：你能推动局面，但别硬来，把难事拆小更省力。',
  tiShengYong: '体生用：容易把精力给出去，先照看好自己的时间与边界。',
  yongKeTi: '用克体：外部压力偏大，今天适合守与补，不急着拍板。',
}

export const ORACLE_SIGNS: OracleSign[] = [
  {
    no: 1,
    title: '春水初生',
    glyph: '春',
    level: '上吉',
    poem: ['春水初生岸，微风不费催。', '事从轻处起，心向明处开。'],
    reading: '很多事不必一上来就使满力。先把最小的一步做出来，节奏会自己接上。别急着要一个宏大结果，今天适合让事情轻轻地开始。',
    yi: ['开始一件拖了很久的小事', '把计划缩到明天也能完成', '和信任的人聊十分钟'],
    ji: ['一次安排太满', '拿别人的进度吓自己'],
  },
  {
    no: 2,
    title: '云开见月',
    glyph: '月',
    level: '上吉',
    poem: ['云散月自来，不须问几更。', '手边灯已亮，先照眼前程。'],
    reading: '迷雾会散，但不靠原地等。你手里已经有一件事能立刻做，先把它做好，答案往往在做里慢慢显出来。',
    yi: ['整理眼前最小的一步', '把纠结写成本月能做的事', '给自己一个明确的截止时间'],
    ji: ['反复推演最坏结局', '在信息不足时仓促定论'],
  },
  {
    no: 3,
    title: '松风入袖',
    glyph: '松',
    level: '中吉',
    poem: ['松风过山岗，行囊莫太满。', '留一分从容，好过九分赶。'],
    reading: '今天适合做减法。把不重要的邀约、任务或解释放下一件，心里会腾出位置给真正重要的事。',
    yi: ['推掉一件可去可不去的安排', '清理桌面和待办', '慢一点把一件事做完整'],
    ji: ['同时开太多窗口', '把忙当成进展'],
  },
  {
    no: 4,
    title: '石上清泉',
    glyph: '泉',
    level: '中吉',
    poem: ['泉从石罅出，细细却能长。', '难处留余地，回身路更宽。'],
    reading: '看似卡住的地方，其实有一条细路。不要硬碰硬，换个角度、把条件讲清楚，事情会松动一点。',
    yi: ['把难题拆成三步', '换一种说法再沟通一次', '给自己留一个备选方案'],
    ji: ['一句定输赢', '在情绪上头时做决定'],
  },
  {
    no: 5,
    title: '灯下书声',
    glyph: '灯',
    level: '上吉',
    poem: ['一灯照旧卷，字里有微光。', '今日多读页，明朝不慌张。'],
    reading: '这是一支积累签。今天学到的、读到的、练到的东西不会立刻兑现，但会在下次需要时托住你。',
    yi: ['读二十页书或一节教程', '把不会的地方记下来', '完成一次小而完整的练习'],
    ji: ['只收藏不消化', '拿学习当逃避行动的借口'],
  },
  {
    no: 6,
    title: '雁过长空',
    glyph: '雁',
    level: '平签',
    poem: ['雁去不留影，天高各自飞。', '有些事不问，反而心里明。'],
    reading: '不是所有关系都要追一个答案。今天适合把注意力收回来，少问一句为什么，多看看对方实际做了什么。',
    yi: ['观察事实而不是猜心', '把注意力放回自己的安排', '给一件事留出时间'],
    ji: ['反复翻旧聊天记录', '向不在乎你的人讨解释'],
  },
  {
    no: 7,
    title: '小舟系柳',
    glyph: '舟',
    level: '蓄势',
    poem: ['小舟系柳岸，不是不肯行。', '等一阵顺风，也等心定。'],
    reading: '暂停不是失败。条件还没成熟时，先系好舟、补好桨；等风向清楚一点再走，会比现在硬撑更省力。',
    yi: ['补齐一个缺的条件', '休息好再决定', '准备一份备选计划'],
    ji: ['因为焦虑而盲动', '把等待变成无限拖延'],
  },
  {
    no: 8,
    title: '竹影扫阶',
    glyph: '竹',
    level: '平签',
    poem: ['竹影扫阶去，尘尘自不惊。', '少答一句嘴，多留三分情。'],
    reading: '今天的人际课题是少消耗。不必每一句都回应，也不必证明自己有理。把力气留给值得的人。',
    yi: ['先听完再回应', '把争论改天再谈', '和舒服的人吃顿饭'],
    ji: ['在群里争对错', '把一时的气话当真'],
  },
  {
    no: 9,
    title: '石榴结实',
    glyph: '榴',
    level: '中吉',
    poem: ['花开不必夸，结子自然沉。', '慢慢做一事，日后再看人。'],
    reading: '成果在看不见的地方累积。今天适合坐得住，把一件普通事做扎实；不用急着展示，时间会替你留下证据。',
    yi: ['重复一次基本功', '把一件作品改好一点', '记录今天完成的事'],
    ji: ['急着证明自己', '因为暂时没掌声就放弃'],
  },
  {
    no: 10,
    title: '归燕寻梁',
    glyph: '燕',
    level: '中吉',
    poem: ['旧燕回旧梁，认得旧时檐。', '若问归何处，心安便是家。'],
    reading: '熟悉的地方有它的温度，也可能有旧习惯。今天适合分辨：你怀念的是人，还是当时的安全感？',
    yi: ['联系一位很久没见的老朋友', '回到让你放松的日常', '想想现在真正需要什么'],
    ji: ['只凭回忆做决定', '为了合群委屈边界'],
  },
  {
    no: 11,
    title: '秋山晚照',
    glyph: '秋',
    level: '平签',
    poem: ['晚照落秋山，万般皆有色。', '不必追日头，先把今日惜。'],
    reading: '别把今天过成明天的预备役。晚一点也没关系，先收好眼前这一段，再出发也不迟。',
    yi: ['认真吃一顿饭', '把今天的进度收个尾', '散步十分钟'],
    ji: ['拿今天的懒责备自己', '把休息当浪费时间'],
  },
  {
    no: 12,
    title: '雪里梅枝',
    glyph: '梅',
    level: '上吉',
    poem: ['雪压梅枝低，香从寒处来。', '熬过这一阵，春色自登台。'],
    reading: '这是挺过一段的签。冷的时候不用怀疑自己不够好，先保暖、先撑住；你正在经历的东西会变成底气。',
    yi: ['把目标拆到每天一个小动作', '找一个能说话的人', '坚持一件对的事'],
    ji: ['在最难时全盘否定自己', '硬撑却不求助'],
  },
  {
    no: 13,
    title: '江心月白',
    glyph: '月',
    level: '平签',
    poem: ['月在江心里，风来影自摇。', '莫将一时浪，认作整片潮。'],
    reading: '情绪像水面的月影，会晃，但月亮没丢。今天别用一时的感觉给整段人生下结论。',
    yi: ['把情绪写下来再看', '等一小时再回复', '做一件让自己稳定的小事'],
    ji: ['把一时低潮当永远', '用冲动删除或拉黑'],
  },
  {
    no: 14,
    title: '古井无波',
    glyph: '井',
    level: '蓄势',
    poem: ['古井深无波，静处见天光。', '少听外头话，先问自心房。'],
    reading: '外面声音很多，答案不一定在热闹里。今天适合关掉一点噪音，写写你真正想要什么、怕什么、能承担什么。',
    yi: ['留半小时独处', '写下三个真实想法', '少刷一会儿比较信息'],
    ji: ['拿别人的答案交卷', '在喧闹里做重要决定'],
  },
  {
    no: 15,
    title: '新泥种豆',
    glyph: '豆',
    level: '中吉',
    poem: ['豆种新泥里，露头不用催。', '该你做的事，做完自然来。'],
    reading: '种下去就要允许它慢慢长。今天不用反复扒开土看进度，把该浇的水浇好，然后去过自己的日子。',
    yi: ['按计划完成一件小事', '给成果留一点时间', '记录一个长期目标'],
    ji: ['一天检查十次进度', '刚播种就怪自己没收获'],
  },
  {
    no: 16,
    title: '远岫含烟',
    glyph: '岫',
    level: '平签',
    poem: ['远山含薄雾，不急着看清。', '先走眼前路，一程再一程。'],
    reading: '未来还看不清时，不必强行规划到底。把下一步走到看得见的地方，雾会随着你往前走而散开。',
    yi: ['只定下一步', '问清一个关键信息', '把今天过稳'],
    ji: ['一次把五年想死', '因为看不清就原地不动'],
  },
]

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
  const mixed = (input.seed ^ textHash(`${input.theme}|${input.question ?? ''}`)) >>> 0
  const a = (mixed % 97) + 1
  const b = (Math.floor(mixed / 97) + (mixed % 89)) % 89 + 1
  const signIndex = (mixed + Math.imul(a, 17) + Math.imul(b, 29)) % ORACLE_SIGNS.length
  const sign = ORACLE_SIGNS[signIndex]!
  const at = input.at ?? new Date()
  const result = await calculateMeihuaByNumbers(a, b, at)
  if ('error' in result) return { error: result.error }
  const cast: Cast = result.cast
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
    drawnAt: at.toISOString(),
  }
}
