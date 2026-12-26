/**
 * Augur 知识库 · 可回查的词条底座
 *
 * 每条词条只做三件事：用白话解释术语、指出常见误读、附上可在站内古籍
 * 阅览室逐字回查的原文。引文均为简化字显示，原文繁简以章节页为准；
 * 测试会逐条用 @augur/core 的检索核对引文确实存在于对应书目与章节。
 */

export const KNOWLEDGE_CATEGORY_IDS = ['jichu', 'bazi', 'ziwei', 'meihua', 'sanshi', 'yili'] as const

export type KnowledgeCategoryId = (typeof KNOWLEDGE_CATEGORY_IDS)[number]

export interface KnowledgeCategory {
  id: KnowledgeCategoryId
  label: string
  glyph: string
  description: string
}

export const KNOWLEDGE_CATEGORIES: KnowledgeCategory[] = [
  { id: 'jichu', label: '命理基础', glyph: '基', description: '五行与十神，先学会看关系' },
  { id: 'bazi', label: '子平八字', glyph: '命', description: '月令、用神与格局的入口' },
  { id: 'ziwei', label: '紫微斗数', glyph: '紫', description: '星曜、宫位与四化的流动' },
  { id: 'meihua', label: '梅花易数', glyph: '梅', description: '体用、动爻与心易触机' },
  { id: 'sanshi', label: '三式占法', glyph: '式', description: '六壬四课三传与奇门三奇六仪' },
  { id: 'yili', label: '医理养生', glyph: '医', description: '治未病与情志调摄的古典智慧' },
]

export interface KnowledgeQuote {
  bookId: string
  chapterId: string
  /** 已在站内语料中核对过的原文，去掉换行，保留标点 */
  text: string
  /** 章节页高亮检索词，需出现在 text 中 */
  highlight: string
}

export interface KnowledgeEntry {
  slug: string
  title: string
  subtitle: string
  category: KnowledgeCategoryId
  aliases: string[]
  /** 一句话理解 */
  oneLine: string
  summary: string
  keyPoints: string[]
  quotes: KnowledgeQuote[]
  /** 常见误读与平台边界 */
  misread: string
  /** 延伸检索词：点开直接带入典籍全文检索 */
  searchTerms: string[]
  /** 相关词条 slug */
  related: string[]
  articleSlugs: string[]
}

export const KNOWLEDGE_ENTRIES: KnowledgeEntry[] = [
  {
    slug: 'wuxing-shengke',
    title: '五行生克',
    subtitle: '相生不是吉，相克也不是凶',
    category: 'jichu',
    aliases: ['五行', '生克', '五行相生', '五行相克', '生克制化'],
    oneLine: '先看五种力量如何彼此供养、彼此约束，再谈喜忌。',
    summary:
      '五行是古人给木、火、土、金、水五类关系起的名字。相生像接力，相克像刹车；真正的判断不落在“缺什么补什么”，而在整张盘里谁得到生助、谁受到制约、整体是否失衡。',
    keyPoints: [
      '相生：木生火、火生土、土生金、金生水、水生木，讲的是一路滋养与转化。',
      '相克：木克土、土克水、水克火、火克金、金克木，讲的是约束与边界，不等于坏事。',
      '同一行在不同盘里既可能做帮手，也可能成负担，要放回月令与全局一起衡量。',
    ],
    quotes: [
      {
        bookId: 'sanming-tonghui',
        chapterId: 'ch20',
        text: '盖造化流行天地间，不过阴阳五行而已。阴阳五行，交相为用，不过生克制化而已。',
        highlight: '生克制化',
      },
    ],
    misread: '不是“缺金就要补金”，也不能凭一个字或一个五行断定吉凶。五行讲的是关系，不是商品标签。',
    searchTerms: ['生克制化', '五行相生', '旺相休囚'],
    related: ['shishen', 'yueling', 'yongshen'],
    articleSlugs: ['read-bazi-from-structure'],
  },
  {
    slug: 'shishen',
    title: '十神',
    subtitle: '用“关系”读一张盘',
    category: 'jichu',
    aliases: ['十神关系', '比肩', '劫财', '食神', '伤官', '正财', '偏财', '正官', '七杀', '正印', '偏印'],
    oneLine: '十神不是十位神仙，而是把五行生克换成“我”的视角后的十种称呼。',
    summary:
      '以日干为“我”，看其他干支与我之间的生克关系与阴阳异同，就得到比肩、劫财、食神、伤官、正财、偏财、正官、七杀、正印、偏印。它们描述的是关系模式，不是好坏等级。',
    keyPoints: [
      '我生者为食伤：表达、输出与创造；生我者为印：支持、知识与庇护。',
      '我克者为财：资源与掌控；克我者为官杀：规则、压力与责任。',
      '同我者为比劫：同伴、竞争与自我主张。十神要结合旺衰与所在位置一起看。',
    ],
    quotes: [
      {
        bookId: 'sanming-tonghui',
        chapterId: 'ch20',
        text: '由是天干地支，相合配偶，生克制化，旺相休囚，其名为印、为枭、为食、为伤、为官、为煞、为财、为劫，刑冲破害，虚邀暗合，而变化无穷矣。',
        highlight: '其名为印',
      },
    ],
    misread: '十神名号不带绝对褒贬。不能把“七杀”“伤官”直接当成凶，也不能把“正财”“正印”当成稳赚。',
    searchTerms: ['其名为印', '食神', '正官'],
    related: ['wuxing-shengke', 'yueling', 'yongshen'],
    articleSlugs: ['read-bazi-from-structure'],
  },
  {
    slug: 'yueling',
    title: '月令',
    subtitle: '先看节气给你的季节底色',
    category: 'bazi',
    aliases: ['月支', '提纲', '当令', '得令'],
    oneLine: '月令先定寒暖燥湿与旺衰，再看其他干支怎么配合。',
    summary:
      '月令是出生月份所对应的节气地支，古称“提纲”。它像一张盘的天时：春木舒展、夏火炎上、秋金收敛、冬水收藏。月令只是开局，要合看年月时与透干，不能单凭一个字打包论命。',
    keyPoints: [
      '月令定“当时之气”：先看日主在这个季节是得令还是失令。',
      '古籍常先看月支有没有财官等可用之物，再看其他柱怎么配合。',
      '月令受冲、受合、是否透干，都会改变它在盘里的实际分量。',
    ],
    quotes: [
      {
        bookId: 'sanming-tonghui',
        chapterId: 'ch20',
        text: '正官先看月令，然后方看其余。以五行之气，惟月令当时为最，况四柱各管年限，年管十五，失之太早，时管五十后，失之太迟。',
        highlight: '正官先看月令',
      },
    ],
    misread: '月令不是“月份吉凶表”，同一个月出生的人也不会得到同一个结论；它只提供季节与旺衰的起点。',
    searchTerms: ['月令当时为最', '月令', '得令'],
    related: ['yongshen', 'shishen', 'wuxing-shengke'],
    articleSlugs: ['read-bazi-from-structure'],
  },
  {
    slug: 'yongshen',
    title: '用神',
    subtitle: '不是缺什么补什么，而是找盘中要紧的平衡点',
    category: 'bazi',
    aliases: ['喜神', '忌神', '调候', '通关', '扶抑'],
    oneLine: '用神是让整张盘恢复流通、把力气用对方向的那个抓手。',
    summary:
      '“用神”在不同门派里口径并不完全相同。Augur 采用的读法很克制：先看日主与月令的强弱、寒暖与格局，再看哪一个五行或十神能让整体更中和、更顺畅。它不是开运物品，也不是成功保证。',
    keyPoints: [
      '先看整体偏旺、偏弱、偏寒还是偏燥，找出过犹不及的那一边。',
      '再用调候、通关、扶抑等思路，找能让全局流通的支点。',
      '喜神与忌神会随大运流年变化，不是终身贴签。',
    ],
    quotes: [
      {
        bookId: 'sanming-tonghui',
        chapterId: 'ch19',
        text: '盖用神之喜忌最当分晓，不可毫发误也。',
        highlight: '用神之喜忌',
      },
    ],
    misread: '用神不是万能密码，不同流派取法也会不同。Augur 会标注分歧，不给单一神断，更不卖“补用神”的商品。',
    searchTerms: ['用神之喜忌', '用神', '喜忌'],
    related: ['yueling', 'shishen', 'wuxing-shengke'],
    articleSlugs: ['read-bazi-from-structure', 'what-divination-cannot-answer'],
  },
  {
    slug: 'ziwei-sihua',
    title: '四化',
    subtitle: '禄权科忌，看一件事怎样流动',
    category: 'ziwei',
    aliases: ['化禄', '化权', '化科', '化忌', '四化星'],
    oneLine: '化禄讲资源从哪来，化权讲怎样掌握，化科讲如何被看见，化忌讲执着与卡点。',
    summary:
      '紫微斗数用十干引动四化，把星曜从“静态性格”推到“正在发生的事”。四化不是四个吉凶标签，而是一段能量从获得、掌权、显名到牵挂的过程。',
    keyPoints: [
      '化禄偏资源、机会与享受；化权偏主导、掌控与责任。',
      '化科偏名声、学习与被理解；化忌偏执着、欠缺与需要照顾的地方。',
      '四化要落回本宫、对宫与三方四正合看，不能脱离宫位单独断事件。',
    ],
    quotes: [
      {
        bookId: 'ziwei-doushu',
        chapterId: 'ch4',
        text: '如甲生人廉贞化禄、破军化权、武曲化科、太阳化忌是也，余仿此。',
        highlight: '廉贞化禄',
      },
    ],
    misread: '化忌不等于灾难，它也可能只是你特别放不下的主题；看到“忌”字先别自己吓自己。',
    searchTerms: ['化禄', '化权', '化科', '化忌'],
    related: ['ziwei-xingyao', 'shishen'],
    articleSlugs: ['three-systems-boundaries'],
  },
  {
    slug: 'ziwei-xingyao',
    title: '星曜落宫',
    subtitle: '先看星性，再看落在哪一宫',
    category: 'ziwei',
    aliases: ['星曜', '星性', '命宫', '宫位', '庙旺落陷', '三方四正'],
    oneLine: '同一颗星，落在命宫、财帛宫或迁移宫，说的话完全不同。',
    summary:
      '紫微斗数先辨星曜的五行属性、庙旺落陷与组合，再看它落在哪一个宫位、与哪些星同宫或对照。宫位是“事情发生的场景”，星曜是“场景里的角色”。',
    keyPoints: [
      '星曜属性是底色：如廉贞属火，落在寅木宫得生，气质与落其他宫不同。',
      '宫位是舞台：命宫看自我，官禄看事业，财帛看资源，迁移看外部环境。',
      '要合看三方四正、四化与大限，避免“一颗星定一生”。',
    ],
    quotes: [
      {
        bookId: 'ziwei-doushu',
        chapterId: 'ch4',
        text: '星曜全明生克制化之机，次看落于何宫，如廉真属火在寅宫，乃木乡能生廉真之火，',
        highlight: '次看落于何宫',
      },
    ],
    misread: '庙旺落陷不是好坏判词，只描述星性在不同环境里是否舒展；单看一颗星就下结论，最容易看偏。',
    searchTerms: ['次看落于何宫', '星曜', '命宫'],
    related: ['ziwei-sihua'],
    articleSlugs: ['three-systems-boundaries'],
  },
  {
    slug: 'meihua-tiyong',
    title: '体用互变',
    subtitle: '一卦分主客，三卦看始终',
    category: 'meihua',
    aliases: ['体用', '体卦', '用卦', '本卦', '互卦', '变卦', '体用生克'],
    oneLine: '体卦是自己，用卦是所问之事；本卦是当下，互卦是过程，变卦是去向。',
    summary:
      '梅花易数把一卦拆成体、互、变三层。体卦为主体，用卦为所问之事，看五行生克便知主客之间是生助、消耗还是制约；互卦补中段隐情，变卦看事情往哪里转。',
    keyPoints: [
      '体为主：先立自己一方；用为事：看所问对象或外部条件。',
      '互卦为事情中间的过程，变卦为事情后来的趋向。',
      '体用生克只描述关系与趋势，不是“必成必败”的判决。',
    ],
    quotes: [
      {
        bookId: 'meihua-yishu',
        chapterId: 'ch4',
        text: '大抵体用之说，体卦为主，用卦为事，互卦为事之中间，刻应变卦为事之终。',
        highlight: '体卦为主',
      },
    ],
    misread: '不是看见“用克体”就断倒霉；要结合旺衰与全卦，而且 /oracle 摇签只是娱乐向，不作现实决策依据。',
    searchTerms: ['体卦为主', '体用', '互卦'],
    related: ['meihua-dongyao', 'meihua-xinyi', 'wuxing-shengke'],
    articleSlugs: ['meihua-tiyong-and-change'],
  },
  {
    slug: 'meihua-dongyao',
    title: '动爻',
    subtitle: '变化的按钮：余数为动',
    category: 'meihua',
    aliases: ['动爻', '变爻', '重卦总数', '余数'],
    oneLine: '动爻是卦里发生变化的一根线，动则生变卦。',
    summary:
      '起卦后按重卦总数除六取余数，余数所落之爻就是动爻。动爻标示事情变化的关键处；动了哪一爻，就由那一爻的阴阳翻转，把本卦变出变卦。',
    keyPoints: [
      '动爻用来定“哪里在变”，不是给卦打分数。',
      '动爻把本卦和变卦连起来：本卦看当下，变卦看去向。',
      '一爻动与多爻动的看法不同，梅花更重体用与卦气。',
    ],
    quotes: [
      {
        bookId: 'meihua-yishu',
        chapterId: 'ch2',
        text: '凡起动爻，以重卦总数除六，以余数作动爻。',
        highlight: '余数作动爻',
      },
    ],
    misread: '动爻不是“好爻”或“坏爻”，它只是变化的位置提示；不能把某一爻的爻辞直接当作必然结果。',
    searchTerms: ['余数作动爻', '动爻', '重卦总数'],
    related: ['meihua-tiyong', 'meihua-xinyi'],
    articleSlugs: ['meihua-tiyong-and-change'],
  },
  {
    slug: 'meihua-xinyi',
    title: '心易变通',
    subtitle: '触机而应，但变通不等于随意',
    category: 'meihua',
    aliases: ['心易', '变通', '触机', '观梅'],
    oneLine: '梅花易数重视当下的耳闻目见与心动处，但变通不等于随意。',
    summary:
      '邵雍一脉的“心易”讲的是触机而应：声音、方位、时间、所见之物都可以成为起卦的引子。但古籍同时强调变通与审慎，落到 Augur，就是保留确定性起卦规则，同时不把一段卦文包装成必然预言。',
    keyPoints: [
      '心易是“触物起卦”的方法论，不是凭空许愿或改运。',
      '记录起卦时间与所问之事，比反复摇卦更能看出变化。',
      '同一件事只取一个当下快照，不靠反复重问寻找想要的结果。',
    ],
    quotes: [
      {
        bookId: 'meihua-yishu',
        chapterId: 'ch4',
        text: '得变通之道者，在乎心易之妙耳！',
        highlight: '心易之妙',
      },
    ],
    misread: '变通不是编故事，也不是把一句“吉”当作保证。心易最忌把主观愿望塞进卦里。',
    searchTerms: ['心易之妙', '变通', '观梅数诀'],
    related: ['meihua-tiyong', 'meihua-dongyao'],
    articleSlugs: ['meihua-tiyong-and-change', 'what-divination-cannot-answer'],
  },
  {
    slug: 'liuren-sike',
    title: '四课三传',
    subtitle: '四课看关系，三传看事情怎么走',
    category: 'sanshi',
    aliases: ['大六壬', '六壬', '四课', '三传', '发用', '初传', '中传', '末传'],
    oneLine: '四课是当下各方的关系图，三传是事情展开的三步。',
    summary:
      '大六壬以天地盘起四课，从四课上下之间的生克关系取发用，再排初传、中传、末传，合称三传。它关心的不是某个固定命格，而是当下局势的动态过程。',
    keyPoints: [
      '四课由日干、日支与天地盘相叠而成，先看谁克谁、谁生谁。',
      '三传为初、中、末，分别对应事情的开端、展开与落点。',
      '三传不离四课，说明走多远也要回到当下的关系格局来读。',
    ],
    quotes: [
      {
        bookId: 'liuren-zhinan',
        chapterId: 'ch2',
        text: '四课阴阳既具，须求三传以为发用，则以四课上下审之。',
        highlight: '须求三传以为发用',
      },
    ],
    misread: '六壬流派多，取用神与判断差异大。Augur 只做术语入门，当前不提供六壬排盘结论。',
    searchTerms: ['四课', '三传', '发用'],
    related: ['qimen-sanqi', 'meihua-tiyong'],
    articleSlugs: ['three-systems-boundaries'],
  },
  {
    slug: 'qimen-sanqi',
    title: '三奇六仪',
    subtitle: '奇门起局的底牌：乙丙丁与六甲隐仪',
    category: 'sanshi',
    aliases: ['奇门', '奇门遁甲', '三奇', '六仪', '乙丙丁', '九星', '八门'],
    oneLine: '三奇是乙日奇、丙月奇、丁星奇；六仪是六甲隐在六仪之下，配九宫九星八门起局。',
    summary:
      '奇门遁甲把乙、丙、丁称为三奇，把甲子戊、甲戌己、甲申庚、甲午辛、甲辰壬、甲寅癸称为六仪。甲为元帅不宜显，故藏于六仪之下；再排九星、八门、值符值使，形成一局。',
    keyPoints: [
      '三奇：乙为日奇、丙为月奇、丁为星奇。',
      '六仪：甲子戊、甲戌己、甲申庚、甲午辛、甲辰壬、甲寅癸。',
      '阳遁顺布六仪、逆布三奇，阴遁反之；具体判断还要合看宫、星、门、神。',
    ],
    quotes: [
      {
        bookId: 'qimen-yuanling',
        chapterId: 'ch1',
        text: '乙为日奇，丙为月奇，丁为星奇。',
        highlight: '乙为日奇',
      },
      {
        bookId: 'qimen-yuanling',
        chapterId: 'ch1',
        text: '六仪甲子戊、甲戌己、甲申庚、甲午辛、甲辰壬、甲寅癸。',
        highlight: '甲子戊',
      },
    ],
    misread: '奇门不是“吉门万能”；门吉宫凶仍需细看。Augur 当前不提供奇门排盘，只提供原文与术语入门。',
    searchTerms: ['乙为日奇', '甲子戊', '三奇六仪'],
    related: ['liuren-sike', 'wuxing-shengke'],
    articleSlugs: ['three-systems-boundaries'],
  },
  {
    slug: 'yili-zhiweibing',
    title: '治未病',
    subtitle: '在问题成形之前先处理它',
    category: 'yili',
    aliases: ['未病先防', '既病防变', '预防', '养生'],
    oneLine: '最高明的处理不是等病已成再救火，而是在苗头阶段调整作息与环境。',
    summary:
      '《素问》把“治未病”放在医生干预的第一位：未病先防，既病防变。它是传统医理中的预防观，放到今天也只适合提醒作息、体检与及时就医，不能代替医疗诊断。',
    keyPoints: [
      '未病先防：规律作息、饮食有节、不过度消耗。',
      '既病防变：身体信号出现时及早正规就医，而不是硬扛。',
      '病后防复：恢复期减少反复透支，按医嘱复诊。',
    ],
    quotes: [
      {
        bookId: 'suwen',
        chapterId: 'ch1',
        text: '是故圣人不治已病治未病，不治已乱治未乱，此之谓也。',
        highlight: '治未病',
      },
    ],
    misread: '这是养生与预防理念，不是“自己能治病”，也不构成任何医疗建议；身体不适请及时就医。',
    searchTerms: ['治未病', '未病先防'],
    related: ['yili-tiandan', 'wuxing-shengke'],
    articleSlugs: ['what-divination-cannot-answer'],
  },
  {
    slug: 'yili-tiandan',
    title: '恬淡虚无',
    subtitle: '不是躺平，是不被外物牵着走',
    category: 'yili',
    aliases: ['恬淡', '真气从之', '精神内守', '上古天真论'],
    oneLine: '心不被过度欲望与恐惧拉扯，气息才顺，精神才守得住。',
    summary:
      '“恬淡虚无，真气从之”出自《素问·上古天真论》，讲的是情志与身体的关系：减少过度欲求与情绪内耗，让生活节律回到朴素有序。它不等于消极避世，更不是单凭心态就能治病的承诺。',
    keyPoints: [
      '恬淡：少一点过度欲望与攀比，留出内在余地。',
      '虚无：放下执念与过度控制，不是“什么都没有”。',
      '真气从之：情志安宁时，呼吸、睡眠与节律更容易回到正轨。',
    ],
    quotes: [
      {
        bookId: 'suwen',
        chapterId: 'ch1',
        text: '恬淡虚无，真气从之；',
        highlight: '恬淡虚无',
      },
    ],
    misread: '不是让人放弃治疗或拒绝就医；情绪调摄只作日常自我照护，不能替代专业医疗。',
    searchTerms: ['恬淡虚无', '真气从之', '精神内守'],
    related: ['yili-zhiweibing'],
    articleSlugs: ['what-divination-cannot-answer'],
  },
]

const KNOWLEDGE_BOOK_LABELS: Record<string, string> = {
  'sanming-tonghui': '三命通会',
  'ziwei-doushu': '紫微斗数全书',
  'meihua-yishu': '梅花易数',
  'liuren-zhinan': '六壬指南',
  'qimen-yuanling': '奇门遁甲元灵经',
  suwen: '素问',
}

const KNOWLEDGE_CHAPTER_LABELS: Record<string, string> = {
  'sanming-tonghui/ch19': '卷二',
  'sanming-tonghui/ch20': '卷五',
  'ziwei-doushu/ch4': '卷二 · 安身命例',
  'meihua-yishu/ch2': '卷一 · 象数易理',
  'meihua-yishu/ch4': '卷二 · 体用生克',
  'liuren-zhinan/ch2': '卷一 · 大六壬心印赋',
  'qimen-yuanling/ch1': '全书',
  'suwen/ch1': '卷一 · 上古天真论',
}

/** 古籍出处标签：如《三命通会》卷五；只用于展示，回查链接仍指向真实章节 */
export function knowledgeSourceLabel(quote: Pick<KnowledgeQuote, 'bookId' | 'chapterId'>): string {
  const book = KNOWLEDGE_BOOK_LABELS[quote.bookId] ?? quote.bookId
  const chapter = KNOWLEDGE_CHAPTER_LABELS[`${quote.bookId}/${quote.chapterId}`]
  return chapter ? `《${book}》${chapter}` : `《${book}》`
}

export function getKnowledgeEntry(slug: string): KnowledgeEntry | null {
  return KNOWLEDGE_ENTRIES.find((entry) => entry.slug === slug) ?? null
}

export function getKnowledgeCategory(id: KnowledgeCategoryId): KnowledgeCategory {
  return KNOWLEDGE_CATEGORIES.find((category) => category.id === id) ?? KNOWLEDGE_CATEGORIES[0]!
}