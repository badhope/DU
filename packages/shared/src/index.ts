import { z } from 'zod'

/** 问事领域：与内核 ReadingDomain 保持一致，中文标签只在展示层使用 */
export const DOMAIN_IDS = ['career', 'love', 'study', 'health', 'wealth', 'family', 'general'] as const

export const DOMAIN_OPTIONS = [
  { value: 'career', label: '前程 · 工作', short: '前程', hint: '换工作、晋升、合作与选择' },
  { value: 'love', label: '感情 · 关系', short: '感情', hint: '相处、沟通、承诺与边界' },
  { value: 'study', label: '学业 · 考试', short: '学业', hint: '备考、方向、专注与节奏' },
  { value: 'health', label: '身心 · 状态', short: '身心', hint: '作息、压力与生活节律（不作诊断）' },
  { value: 'wealth', label: '钱财 · 交易', short: '钱财', hint: '预算、收支与风险承受（不荐股）' },
  { value: 'family', label: '家人 · 居所', short: '家人', hint: '家庭分工、居住与照护安排' },
  { value: 'general', label: '说不清 · 整体', short: '整体', hint: '暂时无法归类，先从整体看' },
] as const

export type DomainId = (typeof DOMAIN_IDS)[number]

export const DOMAIN_LABEL: Record<DomainId, string> = Object.fromEntries(
  DOMAIN_OPTIONS.map((item) => [item.value, item.label]),
) as Record<DomainId, string>

export const GENDER_OPTIONS = [
  { value: 'unknown', label: '暂不填写' },
  { value: 'female', label: '女' },
  { value: 'male', label: '男' },
] as const

export const CLAIM_STATUS_OPTIONS = [
  { value: 'pending', label: '待应验', tone: 'wait' },
  { value: 'hit', label: '已应验', tone: 'good' },
  { value: 'miss', label: '未应验', tone: 'bad' },
  { value: 'unknown', label: '说不清', tone: 'muted' },
] as const

export type ClaimStatusId = (typeof CLAIM_STATUS_OPTIONS)[number]['value']

export const SITE_NAME = 'Augur'
export const SITE_TAGLINE = '先算事实，再谈选择'
export const SITE_DESCRIPTION =
  'Augur 是一个以确定性排盘为事实底座的传统文化研究与自省平台：三师会诊、古籍原文可核、应验簿长期校准。'

/** 创建问事的请求体 */
export const BirthSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, '出生日期格式应为 YYYY-MM-DD'),
  time: z.string().regex(/^\d{2}:\d{2}$/, '出生时间格式应为 HH:mm'),
  gender: z.enum(['male', 'female', 'unknown']).default('unknown'),
  longitude: z.number().min(70).max(140).optional(),
})

export const ReadingCreateSchema = z.object({
  question: z.string().trim().min(2, '问题至少写两个字').max(600, '问题请控制在 600 字以内'),
  domain: z.enum(DOMAIN_IDS).default('general'),
  birth: BirthSchema.optional(),
})

export type ReadingCreateInput = z.infer<typeof ReadingCreateSchema>

export const ChartBaziSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}$/),
  gender: z.enum(['male', 'female', 'unknown']).default('unknown'),
  longitude: z.number().min(70).max(140).optional(),
})

export const ChartMeihuaSchema = z.object({
  question: z.string().trim().max(300).optional(),
  at: z.number().int().optional(),
})

export const ORACLE_THEMES = [
  { value: 'general', label: '随缘', hint: '不设主题，只看此刻气象' },
  { value: 'career', label: '前程', hint: '工作、选择与行动' },
  { value: 'study', label: '学业', hint: '考试、专注与积累' },
  { value: 'love', label: '缘分', hint: '关系、沟通与心意' },
  { value: 'inspire', label: '灵感', hint: '创作、点子与破局' },
] as const

export type OracleThemeId = (typeof ORACLE_THEMES)[number]['value']

export const OracleDrawSchema = z.object({
  theme: z.enum(['general', 'career', 'study', 'love', 'inspire']).default('general'),
  question: z.string().trim().max(60, '心里那件事请控制在 60 字以内').optional(),
  seed: z.number().int().min(1).max(99999999).optional(),
})

export const ClaimUpdateSchema = z.object({
  status: z.enum(['pending', 'hit', 'miss', 'unknown']),
})

export const VoteSchema = z.object({
  choice: z.enum(['a', 'b', 'draw']),
})

export const ProfileSaveSchema = z.object({
  name: z.string().trim().min(1, '请填写档案名称').max(30, '档案名称不超过 30 字'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}$/),
  gender: z.enum(['male', 'female', 'unknown']).default('unknown'),
  longitude: z.number().min(70).max(140).optional(),
  consent: z.literal(true, { message: '需要明确同意后再保存出生信息' }),
})

export const ArticleQuerySchema = z.object({
  tag: z.string().optional(),
  q: z.string().trim().max(60).optional(),
})

/** 统一 API 错误结构：前端只认 message，不依赖内部栈 */
export interface ApiErrorBody {
  ok: false
  code: string
  message: string
  detail?: Record<string, unknown>
}

export interface ApiOk<T> {
  ok: true
  data: T
}
/* 知识库词条与分类：前端可直接用于筛选，服务端用于 sitemap 与测试 */
export * from './knowledge'
