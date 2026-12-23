#!/usr/bin/env node
/**
 * 架构与安全边界门禁。
 *
 * 目标：平台是独立 Web 产品，不是社交软件机器人；确定性内核与会诊模块边界清楚，
 * 敏感信息只在服务端处理，任何页面都不绕过安全网关或硬编码密钥。
 */
import { readdir, readFile, stat } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { dirname, extname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '..')
const errors = []
const notes = []

const SKIP_DIRS = new Set(['node_modules', 'dist', '.nuxt', '.output', '.nitro', '.data', '.git', 'legacy', 'coverage'])
const CODE_EXTS = new Set(['.ts', '.js', '.mjs', '.json', '.vue'])

async function walk(dir, acc = []) {
  if (!existsSync(dir)) return acc
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') && entry.name !== '.env') continue
    const full = join(dir, entry.name)
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue
      await walk(full, acc)
    } else {
      acc.push(full)
    }
  }
  return acc
}

function cjkCount(text) {
  return (text.match(/[\u3400-\u9fff]/g) ?? []).length
}

async function main() {
  const sourceDirs = ['apps', 'packages'].map((dir) => resolve(root, dir))
  const files = []
  for (const dir of sourceDirs) await walk(dir, files)
  const codeFiles = files.filter((file) => CODE_EXTS.has(extname(file)))

  /* 1. 禁止把社交平台/机器人渠道重新引入新代码 */
  const BOT_IM = /(onebot|napcat|qqbot|qq[-_]bot|wechaty|wechat|weixin|telegram|discord\.js|slack-sdk|feishu|dingtalk|wxauto)/i
  for (const file of codeFiles) {
    const rel = relative(root, file)
    const text = await readFile(file, 'utf8')
    const match = text.match(BOT_IM)
    if (match) errors.push(`${rel}: 出现被禁止的机器人/IM 渠道关键词「${match[0]}」`)
    if (/from\s+['"][^'"]*legacy\//.test(text) || /legacy\/src\//.test(text)) {
      errors.push(`${rel}: 新代码不得引用 legacy/ 旧实现`)
    }
  }

  /* 2. 客户端页面/组件不得直接访问数据库、文件系统与密钥工具 */
  const appDir = resolve(root, 'apps/web/app')
  const appFiles = (await walk(appDir)).filter((file) => ['.vue', '.ts'].includes(extname(file)))
  const FORBIDDEN_CLIENT = [
    { pattern: /from\s+['"]@tianji\/db['"]/, label: '导入数据库包 @tianji/db' },
    { pattern: /from\s+['"]better-sqlite3['"]/, label: '导入 better-sqlite3' },
    { pattern: /from\s+['"]drizzle-orm/, label: '导入 drizzle-orm' },
    { pattern: /from\s+['"]node:(fs|fs\/promises|crypto|child_process)['"]/, label: '导入 Node 文件/加密/子进程模块' },
    { pattern: /from\s+['"][^'"]*\/server\/utils\//, label: '直接导入服务端 utils' },
    { pattern: /from\s+['"]@tianji\/agent['"]/, label: '前端直接导入会诊模块' },
  ]
  for (const file of appFiles) {
    const rel = relative(root, file)
    const text = await readFile(file, 'utf8')
    for (const rule of FORBIDDEN_CLIENT) {
      if (rule.pattern.test(text)) errors.push(`${rel}: 客户端禁止${rule.label}`)
    }
  }

  /* 3. 禁止把常见密钥/私钥写进源码 */
  const SECRET_PATTERNS = [
    /\bsk-[A-Za-z0-9]{20,}\b/,
    /\bghp_[A-Za-z0-9]{20,}\b/,
    /\bAKIA[0-9A-Z]{16}\b/,
    /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  ]
  for (const file of codeFiles) {
    const rel = relative(root, file)
    const text = await readFile(file, 'utf8')
    if (SECRET_PATTERNS.some((pattern) => pattern.test(text))) {
      errors.push(`${rel}: 疑似硬编码密钥或私钥`)
    }
  }

  /* 4. 安全网关必须位于问事与会诊流程最前，且创建报告必须走统一入口 */
  const readingsUtil = resolve(root, 'apps/web/server/utils/readings.ts')
  if (!existsSync(readingsUtil)) errors.push('缺少 apps/web/server/utils/readings.ts')
  else {
    const text = await readFile(readingsUtil, 'utf8')
    if (!/checkSafety\s*\(/.test(text) || !/isBlocking\s*\(/.test(text)) {
      errors.push('apps/web/server/utils/readings.ts: 创建报告必须调用 checkSafety / isBlocking 安全网关')
    }
    if (!/composeBlindMatch\s*\(/.test(text)) {
      errors.push('apps/web/server/utils/readings.ts: 必须通过确定性 composeBlindMatch 生成会诊')
    }
  }
  const readingsPost = resolve(root, 'apps/web/server/api/readings/index.post.ts')
  if (!existsSync(readingsPost)) errors.push('缺少问事创建接口 apps/web/server/api/readings/index.post.ts')
  else {
    const text = await readFile(readingsPost, 'utf8')
    if (!/createReading\s*\(/.test(text)) errors.push('问事创建接口必须统一调用 createReading（不得绕过安全网关）')
  }
  const agentWorkflow = resolve(root, 'apps/agent/src/workflow.ts')
  if (!existsSync(agentWorkflow)) errors.push('缺少 apps/agent/src/workflow.ts')
  else {
    const text = await readFile(agentWorkflow, 'utf8')
    if (!/checkSafety\s*\(/.test(text) || !/isBlocking\s*\(/.test(text)) {
      errors.push('apps/agent/src/workflow.ts: Agent 工作流必须再次调用安全网关')
    }
  }
  const agentApp = resolve(root, 'apps/agent/src/app.ts')
  if (existsSync(agentApp)) {
    const text = await readFile(agentApp, 'utf8')
    if (!/checkSafety\s*\(/.test(text) || !/isBlocking\s*\(/.test(text)) {
      errors.push('apps/agent/src/app.ts: HTTP 入口必须先过安全网关')
    }
  }

  /* 5. 界面语言：页面必须有中文内容，html lang 必须为 zh-CN */
  const pagesDir = resolve(root, 'apps/web/app/pages')
  const pageFiles = (await walk(pagesDir)).filter((file) => extname(file) === '.vue')
  if (pageFiles.length < 10) errors.push(`页面数量仅 ${pageFiles.length} 个，平台页面不完整`)
  for (const file of pageFiles) {
    const rel = relative(root, file)
    const text = await readFile(file, 'utf8')
    if (cjkCount(text) < 30) errors.push(`${rel}: 页面中文内容过少，请确认界面语言为中文`)
    if (/useHead\s*\(\s*\{\s*title\s*:\s*['"][A-Za-z]/.test(text)) errors.push(`${rel}: 页面 title 需为中文`)
  }
  const nuxtConfigPath = resolve(root, 'apps/web/nuxt.config.ts')
  if (!existsSync(nuxtConfigPath)) errors.push('缺少 apps/web/nuxt.config.ts')
  else {
    const text = await readFile(nuxtConfigPath, 'utf8')
    if (!/lang:\s*['"]zh-CN['"]/.test(text)) errors.push('nuxt.config.ts: htmlAttrs.lang 必须为 zh-CN')
  }

  /* 6. 版本号统一 0.0.x；环境变量文件不得提交 */
  const packageFiles = [
    resolve(root, 'package.json'),
    ...['apps/web', 'apps/agent', 'packages/core', 'packages/shared', 'packages/db'].map((dir) =>
      resolve(root, dir, 'package.json'),
    ),
  ]
  for (const file of packageFiles) {
    if (!existsSync(file)) {
      errors.push(`缺少 package.json：${relative(root, file)}`)
      continue
    }
    const pkg = JSON.parse(await readFile(file, 'utf8'))
    if (!/^0\.0\.\d+$/.test(pkg.version ?? '')) {
      errors.push(`${relative(root, file)}: 版本号「${pkg.version}」应统一为 0.0.x 三段式`)
    }
  }
  for (const envFile of ['.env', 'apps/web/.env', 'apps/agent/.env']) {
    if (existsSync(resolve(root, envFile))) errors.push(`${envFile}: 本地环境变量文件不得留在仓库中`)
  }

  /* 7. Agent 层不得反向依赖平台数据库 / Web 内部实现 */
  const agentDir = resolve(root, 'apps/agent/src')
  for (const file of await walk(agentDir)) {
    if (!['.ts', '.js', '.mjs'].includes(extname(file))) continue
    const rel = relative(root, file)
    const text = await readFile(file, 'utf8')
    if (/@tianji\/db|better-sqlite3|drizzle-orm|apps\/web\/server/.test(text)) {
      errors.push(`${rel}: Agent 模块必须保持可独立替换，不得依赖平台数据库或 Web 内部代码`)
    }
  }

  /* 8. 语料资产存在且规模合理 */
  const manifestPath = resolve(root, 'apps/web/public/corpus/manifest.json')
  if (!existsSync(manifestPath)) errors.push('缺少公版语料 manifest：apps/web/public/corpus/manifest.json')
  else {
    const manifest = JSON.parse(await readFile(manifestPath, 'utf8'))
    const books = Array.isArray(manifest.books) ? manifest.books.length : 0
    if (books < 12) errors.push(`公版语料仅 ${books} 部，少于 12 部`)
    if ((manifest.totalChars ?? 0) < 1_500_000) errors.push(`公版语料总字数 ${manifest.totalChars}，低于 150 万字基线`)
    notes.push(`公版语料：${books} 部 / ${manifest.totalChars} 字`)
  }

  notes.unshift(`已扫描 ${codeFiles.length} 个源码/配置文件，${appFiles.length} 个前端文件，${pageFiles.length} 个页面`)

  console.log('\n架构与安全边界门禁')
  for (const note of notes) console.log(`  · ${note}`)

  if (errors.length) {
    console.error(`\n✗ 边界门禁未通过，共 ${errors.length} 个问题：`)
    for (const error of errors) console.error(`  - ${error}`)
    process.exit(1)
  }
  console.log('\n✓ 边界门禁通过：无机器人渠道回流、无客户端越权、安全网关在位、版本号与中文界面合规')
}

main().catch((error) => {
  console.error('边界门禁运行失败：', error)
  process.exit(1)
})