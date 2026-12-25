export type NavGroupId = 'ask' | 'chart' | 'canon' | 'journal'

export interface NavItem {
  id: string
  group: NavGroupId
  label: string
  shortLabel?: string
  to: string
  path: string
  query?: Record<string, string>
  glyph: string
  desc: string
  keywords: string[]
}

export interface NavGroup {
  id: NavGroupId
  label: string
  tagline: string
  glyph: string
  items: NavItem[]
}

export interface UtilityNavItem {
  id: string
  label: string
  to: string
  glyph: string
  desc: string
  keywords: string[]
}

/**
 * 全站一级与二级导航目录。
 * 桌面导航、侧边抽屉、命令面板与页脚都从这里取数据，避免各端入口漂移。
 */
export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'ask',
    label: '问占',
    tagline: '把一件事问清楚',
    glyph: '问',
    items: [
      {
        id: 'divine',
        group: 'ask',
        label: '问事会诊',
        to: '/divine',
        path: '/divine',
        glyph: '问',
        desc: '写下现实处境，两师独立会诊，附可核古籍与可验证断言',
        keywords: ['问事', '会诊', '问卦', '占卜', 'ai', '两师'],
      },
      {
        id: 'oracle',
        group: 'ask',
        label: '摇签小玩',
        to: '/oracle',
        path: '/oracle',
        glyph: '签',
        desc: '静心摇一支签，看一句当下提醒，不做运势判决',
        keywords: ['摇签', '抽签', '签筒', '灵签', '签文'],
      },
    ],
  },
  {
    id: 'chart',
    label: '排盘',
    tagline: '三套系统，各有边界',
    glyph: '盘',
    items: [
      {
        id: 'bazi',
        group: 'chart',
        label: '子平八字',
        to: '/chart?tab=bazi',
        path: '/chart',
        query: { tab: 'bazi' },
        glyph: '命',
        desc: '真太阳时排四柱，看十神、藏干、纳音、五行与大运流年',
        keywords: ['八字', '子平', '四柱', '大运', '十神', '排盘'],
      },
      {
        id: 'ziwei',
        group: 'chart',
        label: '紫微斗数',
        to: '/chart?tab=ziwei',
        path: '/chart',
        query: { tab: 'ziwei' },
        glyph: '星',
        desc: '十二宫盘、主辅星、四化与大限，按主题而不是吉凶读',
        keywords: ['紫微', '斗数', '十二宫', '四化', '排盘'],
      },
      {
        id: 'meihua',
        group: 'chart',
        label: '梅花易数',
        to: '/chart?tab=meihua',
        path: '/chart',
        query: { tab: 'meihua' },
        glyph: '卦',
        desc: '按起卦时刻出本卦、互卦、变卦，看动爻与体用关系',
        keywords: ['梅花', '起卦', '本卦', '变卦', '体用', '排盘'],
      },
    ],
  },
  {
    id: 'canon',
    label: '典籍',
    tagline: '回到原文与术语',
    glyph: '典',
    items: [
      {
        id: 'library',
        group: 'canon',
        label: '典籍阅览室',
        to: '/library',
        path: '/library',
        glyph: '典',
        desc: '十二部公版古籍全文入库，按学问分类翻阅、逐字检索原文',
        keywords: ['典籍', '古籍', '原文', '阅览室', '书', '检索'],
      },
      {
        id: 'knowledge',
        group: 'canon',
        label: '知识库',
        to: '/knowledge',
        path: '/knowledge',
        glyph: '知',
        desc: '术语白话、常见误读、原文出处与延伸阅读，一条一条讲清楚',
        keywords: ['知识库', '术语', '词条', '概念', '四化', '用神', '体用'],
      },
      {
        id: 'masters',
        group: 'canon',
        label: '三师榜',
        to: '/masters',
        path: '/masters',
        glyph: '师',
        desc: '三派先生的方法与边界，以及按威尔逊下界展示的公开榜单',
        keywords: ['三师', '先生', '榜单', '大师', '排名'],
      },
    ],
  },
  {
    id: 'journal',
    label: '手记',
    tagline: '把话交给时间检验',
    glyph: '记',
    items: [
      {
        id: 'articles',
        group: 'journal',
        label: '方法论文章',
        to: '/articles',
        path: '/articles',
        glyph: '文',
        desc: '使用边界、典籍阅读方法与问事技巧，不写运势营销',
        keywords: ['文章', '方法论', '阅读', '教程', '边界'],
      },
      {
        id: 'ledger',
        group: 'journal',
        label: '应验簿',
        to: '/ledger',
        path: '/ledger',
        glyph: '验',
        desc: '把报告里说过的话记下来，到期亲自回填应验或未应验',
        keywords: ['应验簿', '应验', '回填', '记录', '断言', '校准'],
      },
    ],
  },
]

export const FLAT_NAV: NavItem[] = NAV_GROUPS.flatMap((group) => group.items)

export const UTILITY_NAV: UtilityNavItem[] = [
  {
    id: 'me',
    label: '我的档案',
    to: '/me',
    glyph: '我',
    desc: '问事记录、应验进度与加密出生档案',
    keywords: ['我的', '档案', '个人中心', '记录', '出生'],
  },
  {
    id: 'about',
    label: '关于 Augur',
    to: '/about',
    glyph: '关',
    desc: '平台定位、安全边界、隐私说明与开源信息',
    keywords: ['关于', '边界', '隐私', '开源', '说明'],
  },
]

const DEFAULT_CHART_TAB = 'bazi'

/** 判断某个二级入口是否处于当前页面（含排盘页的 tab 维度） */
export function isNavItemActive(
  item: Pick<NavItem, 'path' | 'query'>,
  path: string,
  query: Record<string, unknown> = {},
): boolean {
  if (item.path === '/chart') {
    if (path !== '/chart') return false
    const expected = item.query?.tab ?? DEFAULT_CHART_TAB
    const actual = typeof query.tab === 'string' && query.tab ? query.tab : DEFAULT_CHART_TAB
    return actual === expected
  }
  return path === item.path || path.startsWith(`${item.path}/`)
}

/** 当前路径所属的一级分组；首页、登录、报告等独立页面返回 null */
export function findNavGroupForPath(
  path: string,
  query: Record<string, unknown> = {},
): NavGroup | null {
  return NAV_GROUPS.find((group) => group.items.some((item) => isNavItemActive(item, path, query))) ?? null
}

export function isGroupActive(
  group: NavGroup,
  path: string,
  query: Record<string, unknown> = {},
): boolean {
  return group.items.some((item) => isNavItemActive(item, path, query))
}