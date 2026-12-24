import { index, integer, real, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core'

/**
 * Augur 数据库模型（SQLite / libSQL 兼容基线）。
 *
 * 约定：
 *  - 主键统一用 text，便于后续迁移到 PostgreSQL 时无痛保留业务 ID；
 *  - 时间统一存 timestamp_ms，经 Drizzle 映射为 Date；
 *  - 出生信息、卦面与报告正文属于敏感内容，入库前在应用层加密（*Enc 列）；
 *  - Better Auth 的 user/session/account/verification 表字段与官方 Drizzle 适配器对齐。
 */

export const user = sqliteTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: integer('email_verified', { mode: 'boolean' }).notNull().default(false),
  image: text('image'),
  role: text('role', { enum: ['user', 'operator', 'admin', 'owner'] }).notNull().default('user'),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull(),
})

export const session = sqliteTable(
  'session',
  {
    id: text('id').primaryKey(),
    expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
    token: text('token').notNull().unique(),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
  },
  (table) => [index('session_user_idx').on(table.userId)],
)

export const account = sqliteTable(
  'account',
  {
    id: text('id').primaryKey(),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: integer('access_token_expires_at', { mode: 'timestamp_ms' }),
    refreshTokenExpiresAt: integer('refresh_token_expires_at', { mode: 'timestamp_ms' }),
    scope: text('scope'),
    password: text('password'),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull(),
  },
  (table) => [index('account_user_idx').on(table.userId)],
)

export const verification = sqliteTable(
  'verification',
  {
    id: text('id').primaryKey(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull(),
  },
  (table) => [index('verification_identifier_idx').on(table.identifier)],
)

/** 出生档案：单独同意后保存，出生日期/时间/经度加密 */
export const profiles = sqliteTable(
  'profiles',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    birthEnc: text('birth_enc').notNull(),
    gender: text('gender', { enum: ['male', 'female', 'unknown'] }).notNull().default('unknown'),
    consentAt: integer('consent_at', { mode: 'timestamp_ms' }).notNull(),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull(),
  },
  (table) => [index('profiles_user_idx').on(table.userId)],
)

/** 问事报告：matchEnc 保存加密后的完整 BlindMatch（盘面事实、两师回答、引文、断言） */
export const readings = sqliteTable(
  'readings',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').references(() => user.id, { onDelete: 'set null' }),
    visitorId: text('visitor_id').notNull(),
    question: text('question').notNull(),
    domain: text('domain').notNull(),
    matchEnc: text('match_enc').notNull(),
    engine: text('engine', { enum: ['local', 'agent'] }).notNull().default('local'),
    notice: text('notice'),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
  },
  (table) => [
    index('readings_visitor_idx').on(table.visitorId, table.createdAt),
    index('readings_user_idx').on(table.userId, table.createdAt),
    index('readings_created_idx').on(table.createdAt),
  ],
)

/** 报告的只读分享令牌：一报告一令牌，撤销即删除，公开页不得含出生信息 */
export const readingShares = sqliteTable('reading_shares', {
  token: text('token').primaryKey(),
  readingId: text('reading_id')
    .notNull()
    .unique()
    .references(() => readings.id, { onDelete: 'cascade' }),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
})

/** 应验簿：从报告中抽出的带截止日期断言，到期由用户自行回填 */
export const claims = sqliteTable(
  'claims',
  {
    id: text('id').primaryKey(),
    readingId: text('reading_id')
      .notNull()
      .references(() => readings.id, { onDelete: 'cascade' }),
    userId: text('user_id').references(() => user.id, { onDelete: 'set null' }),
    visitorId: text('visitor_id').notNull(),
    voterKey: text('voter_key').notNull(),
    masterId: text('master_id').notNull(),
    text: text('text').notNull(),
    dueAt: integer('due_at', { mode: 'timestamp_ms' }).notNull(),
    status: text('status', { enum: ['pending', 'hit', 'miss', 'unknown'] }).notNull().default('pending'),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
    resolvedAt: integer('resolved_at', { mode: 'timestamp_ms' }),
  },
  (table) => [
    index('claims_voter_idx').on(table.voterKey, table.status),
    index('claims_reading_idx').on(table.readingId),
    index('claims_due_idx').on(table.dueAt),
  ],
)

/** 报告投票：哪一师的观点更贴近你的处境；用于榜单，不代表准确率承诺 */
export const votes = sqliteTable(
  'votes',
  {
    id: text('id').primaryKey(),
    readingId: text('reading_id')
      .notNull()
      .references(() => readings.id, { onDelete: 'cascade' }),
    voterKey: text('voter_key').notNull(),
    userId: text('user_id').references(() => user.id, { onDelete: 'set null' }),
    choice: text('choice', { enum: ['a', 'b', 'draw'] }).notNull(),
    masterAId: text('master_a_id').notNull(),
    masterBId: text('master_b_id').notNull(),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
  },
  (table) => [uniqueIndex('votes_reading_voter_idx').on(table.readingId, table.voterKey)],
)

/** 排盘工作台保存的盘面 */
export const savedCharts = sqliteTable(
  'saved_charts',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    kind: text('kind', { enum: ['bazi', 'ziwei', 'meihua'] }).notNull(),
    inputEnc: text('input_enc').notNull(),
    resultEnc: text('result_enc').notNull(),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
  },
  (table) => [index('saved_charts_user_idx').on(table.userId, table.createdAt)],
)

/** 内容文章：站内原创研究/使用说明，经内容质量门禁检查 */
export const articles = sqliteTable(
  'articles',
  {
    slug: text('slug').primaryKey(),
    title: text('title').notNull(),
    subtitle: text('subtitle').notNull(),
    category: text('category').notNull(),
    summary: text('summary').notNull(),
    content: text('content').notNull(),
    readMinutes: integer('read_minutes').notNull().default(5),
    published: integer('published', { mode: 'boolean' }).notNull().default(true),
    sort: integer('sort').notNull().default(100),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull(),
  },
  (table) => [index('articles_published_idx').on(table.published, table.sort)],
)

/** 安全网关命中事件：只存哈希与分级，不存问题原文 */
export const safetyEvents = sqliteTable(
  'safety_events',
  {
    id: text('id').primaryKey(),
    userHash: text('user_hash').notNull(),
    level: text('level').notNull(),
    category: text('category').notNull(),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
  },
  (table) => [index('safety_created_idx').on(table.createdAt)],
)

/** 模型/服务用量：用于后台成本看板 */
export const usageEvents = sqliteTable(
  'usage_events',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').references(() => user.id, { onDelete: 'set null' }),
    kind: text('kind').notNull(),
    model: text('model'),
    tokensIn: integer('tokens_in').notNull().default(0),
    tokensOut: integer('tokens_out').notNull().default(0),
    cost: real('cost').notNull().default(0),
    meta: text('meta'),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
  },
  (table) => [index('usage_created_idx').on(table.createdAt)],
)

/** 审计日志：后台操作、权限变更与导出 */
export const auditLogs = sqliteTable(
  'audit_logs',
  {
    id: text('id').primaryKey(),
    actorId: text('actor_id').references(() => user.id, { onDelete: 'set null' }),
    action: text('action').notNull(),
    target: text('target'),
    detail: text('detail'),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
  },
  (table) => [index('audit_created_idx').on(table.createdAt)],
)

export const schema = {
  user,
  session,
  account,
  verification,
  profiles,
  readings,
  readingShares,
  claims,
  votes,
  savedCharts,
  articles,
  safetyEvents,
  usageEvents,
  auditLogs,
}

export type DbUser = typeof user.$inferSelect
export type DbReading = typeof readings.$inferSelect
export type DbClaim = typeof claims.$inferSelect
export type DbArticle = typeof articles.$inferSelect
export type DbSavedChart = typeof savedCharts.$inferSelect