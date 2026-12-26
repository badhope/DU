import Database from 'better-sqlite3'
import { drizzle, type BetterSQLite3Database } from 'drizzle-orm/better-sqlite3'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { schema } from './schema'

export type AugurDb = BetterSQLite3Database<typeof schema>

const DDL = `
CREATE TABLE IF NOT EXISTS "user" (
  "id" text PRIMARY KEY NOT NULL,
  "name" text NOT NULL,
  "email" text NOT NULL,
  "email_verified" integer DEFAULT 0 NOT NULL,
  "image" text,
  "role" text DEFAULT 'user' NOT NULL,
  "created_at" integer NOT NULL,
  "updated_at" integer NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "user_email_unique" ON "user" ("email");

CREATE TABLE IF NOT EXISTS "session" (
  "id" text PRIMARY KEY NOT NULL,
  "expires_at" integer NOT NULL,
  "token" text NOT NULL,
  "created_at" integer NOT NULL,
  "updated_at" integer NOT NULL,
  "ip_address" text,
  "user_agent" text,
  "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE cascade
);
CREATE UNIQUE INDEX IF NOT EXISTS "session_token_unique" ON "session" ("token");
CREATE INDEX IF NOT EXISTS "session_user_idx" ON "session" ("user_id");

CREATE TABLE IF NOT EXISTS "account" (
  "id" text PRIMARY KEY NOT NULL,
  "account_id" text NOT NULL,
  "provider_id" text NOT NULL,
  "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE cascade,
  "access_token" text,
  "refresh_token" text,
  "id_token" text,
  "access_token_expires_at" integer,
  "refresh_token_expires_at" integer,
  "scope" text,
  "password" text,
  "created_at" integer NOT NULL,
  "updated_at" integer NOT NULL
);
CREATE INDEX IF NOT EXISTS "account_user_idx" ON "account" ("user_id");

CREATE TABLE IF NOT EXISTS "verification" (
  "id" text PRIMARY KEY NOT NULL,
  "identifier" text NOT NULL,
  "value" text NOT NULL,
  "expires_at" integer NOT NULL,
  "created_at" integer NOT NULL,
  "updated_at" integer NOT NULL
);
CREATE INDEX IF NOT EXISTS "verification_identifier_idx" ON "verification" ("identifier");

CREATE TABLE IF NOT EXISTS "profiles" (
  "id" text PRIMARY KEY NOT NULL,
  "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE cascade,
  "name" text NOT NULL,
  "birth_enc" text NOT NULL,
  "gender" text DEFAULT 'unknown' NOT NULL,
  "consent_at" integer NOT NULL,
  "created_at" integer NOT NULL,
  "updated_at" integer NOT NULL
);
CREATE INDEX IF NOT EXISTS "profiles_user_idx" ON "profiles" ("user_id");

CREATE TABLE IF NOT EXISTS "readings" (
  "id" text PRIMARY KEY NOT NULL,
  "user_id" text REFERENCES "user"("id") ON DELETE set null,
  "visitor_id" text NOT NULL,
  "question" text NOT NULL,
  "domain" text NOT NULL,
  "match_enc" text NOT NULL,
  "engine" text DEFAULT 'local' NOT NULL,
  "notice" text,
  "created_at" integer NOT NULL
);
CREATE INDEX IF NOT EXISTS "readings_visitor_idx" ON "readings" ("visitor_id", "created_at");
CREATE INDEX IF NOT EXISTS "readings_user_idx" ON "readings" ("user_id", "created_at");
CREATE INDEX IF NOT EXISTS "readings_created_idx" ON "readings" ("created_at");

CREATE TABLE IF NOT EXISTS "reading_shares" (
  "token" text PRIMARY KEY NOT NULL,
  "reading_id" text NOT NULL UNIQUE REFERENCES "readings"("id") ON DELETE cascade,
  "created_at" integer NOT NULL
);

CREATE TABLE IF NOT EXISTS "claims" (
  "id" text PRIMARY KEY NOT NULL,
  "reading_id" text NOT NULL REFERENCES "readings"("id") ON DELETE cascade,
  "user_id" text REFERENCES "user"("id") ON DELETE set null,
  "visitor_id" text NOT NULL,
  "voter_key" text NOT NULL,
  "master_id" text NOT NULL,
  "text" text NOT NULL,
  "due_at" integer NOT NULL,
  "status" text DEFAULT 'pending' NOT NULL,
  "created_at" integer NOT NULL,
  "resolved_at" integer
);
CREATE INDEX IF NOT EXISTS "claims_voter_idx" ON "claims" ("voter_key", "status");
CREATE INDEX IF NOT EXISTS "claims_reading_idx" ON "claims" ("reading_id");
CREATE INDEX IF NOT EXISTS "claims_due_idx" ON "claims" ("due_at");

CREATE TABLE IF NOT EXISTS "votes" (
  "id" text PRIMARY KEY NOT NULL,
  "reading_id" text NOT NULL REFERENCES "readings"("id") ON DELETE cascade,
  "voter_key" text NOT NULL,
  "user_id" text REFERENCES "user"("id") ON DELETE set null,
  "choice" text NOT NULL,
  "master_a_id" text NOT NULL,
  "master_b_id" text NOT NULL,
  "created_at" integer NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "votes_reading_voter_idx" ON "votes" ("reading_id", "voter_key");

CREATE TABLE IF NOT EXISTS "saved_charts" (
  "id" text PRIMARY KEY NOT NULL,
  "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE cascade,
  "title" text NOT NULL,
  "kind" text NOT NULL,
  "input_enc" text NOT NULL,
  "result_enc" text NOT NULL,
  "created_at" integer NOT NULL
);
CREATE INDEX IF NOT EXISTS "saved_charts_user_idx" ON "saved_charts" ("user_id", "created_at");

CREATE TABLE IF NOT EXISTS "articles" (
  "slug" text PRIMARY KEY NOT NULL,
  "title" text NOT NULL,
  "subtitle" text NOT NULL,
  "category" text NOT NULL,
  "summary" text NOT NULL,
  "content" text NOT NULL,
  "read_minutes" integer DEFAULT 5 NOT NULL,
  "published" integer DEFAULT 1 NOT NULL,
  "sort" integer DEFAULT 100 NOT NULL,
  "created_at" integer NOT NULL,
  "updated_at" integer NOT NULL
);
CREATE INDEX IF NOT EXISTS "articles_published_idx" ON "articles" ("published", "sort");

CREATE TABLE IF NOT EXISTS "safety_events" (
  "id" text PRIMARY KEY NOT NULL,
  "user_hash" text NOT NULL,
  "level" text NOT NULL,
  "category" text NOT NULL,
  "created_at" integer NOT NULL
);
CREATE INDEX IF NOT EXISTS "safety_created_idx" ON "safety_events" ("created_at");

CREATE TABLE IF NOT EXISTS "usage_events" (
  "id" text PRIMARY KEY NOT NULL,
  "user_id" text REFERENCES "user"("id") ON DELETE set null,
  "kind" text NOT NULL,
  "model" text,
  "tokens_in" integer DEFAULT 0 NOT NULL,
  "tokens_out" integer DEFAULT 0 NOT NULL,
  "cost" real DEFAULT 0 NOT NULL,
  "meta" text,
  "created_at" integer NOT NULL
);
CREATE INDEX IF NOT EXISTS "usage_created_idx" ON "usage_events" ("created_at");

CREATE TABLE IF NOT EXISTS "audit_logs" (
  "id" text PRIMARY KEY NOT NULL,
  "actor_id" text REFERENCES "user"("id") ON DELETE set null,
  "action" text NOT NULL,
  "target" text,
  "detail" text,
  "created_at" integer NOT NULL
);
CREATE INDEX IF NOT EXISTS "audit_created_idx" ON "audit_logs" ("created_at");
`

/** 从当前目录向上寻找 monorepo 根，保证 dev / 构建 / 启动落在同一个数据库文件 */
export function resolveDbPath(): string {
  if (process.env.AUGUR_DB_PATH) return resolve(process.env.AUGUR_DB_PATH)
  let dir = process.cwd()
  for (let depth = 0; depth < 7; depth++) {
    const pkg = join(dir, 'package.json')
    if (existsSync(pkg)) {
      try {
        const parsed = JSON.parse(readFileSync(pkg, 'utf8')) as { name?: string }
        if (parsed.name === 'augur-platform') return join(dir, '.data', 'augur.sqlite')
      } catch {
        /* 忽略无权限或非 JSON 的 package.json */
      }
    }
    const parent = dirname(dir)
    if (parent === dir) break
    dir = parent
  }
  return resolve(process.cwd(), '.data', 'augur.sqlite')
}

export function applySchema(sqlite: Database.Database): void {
  sqlite.pragma('journal_mode = WAL')
  sqlite.pragma('synchronous = NORMAL')
  sqlite.pragma('busy_timeout = 5000')
  sqlite.pragma('foreign_keys = ON')
  sqlite.exec(DDL)
}

export function createDb(path: string = resolveDbPath()): { db: AugurDb; sqlite: Database.Database; path: string } {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true })
  const sqlite = new Database(path)
  applySchema(sqlite)
  const db = drizzle(sqlite, { schema })
  return { db, sqlite, path }
}

let singleton: { db: AugurDb; sqlite: Database.Database; path: string } | null = null

export function getDb(): AugurDb {
  singleton ??= createDb()
  return singleton.db
}

export function getSqlite(): Database.Database {
  singleton ??= createDb()
  return singleton.sqlite
}

/** 仅测试使用：关闭单例，下一次 getDb 重新连接 */
export function resetDbSingleton(): void {
  if (singleton) {
    try {
      singleton.sqlite.close()
    } catch {
      /* ignore */
    }
  }
  singleton = null
}

export { schema }