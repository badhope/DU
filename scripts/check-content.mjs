#!/usr/bin/env node
/**
 * 内容质量门禁。
 *
 * 目标：文章不是“凑字数”，而是真正能帮读者把工具用对。
 * 检查项：
 *  1. 元数据完整：slug、标题、副标题、分类、摘要、阅读时长；
 *  2. 中文正文最低字数、至少 3 个二级标题、无一级标题（页面负责 H1）；
 *  3. 每个二级小节有实质内容，不是空标题；
 *  4. 禁用绝对承诺、恐吓、宿命判词与改运营销词；
 *  5. 必须给出可执行建议，并包含“不预测/不替代专业意见”一类边界说明；
 *  6. 标题/摘要/小节标题以中文为主，不夹带英文标题；
 *  7. slug 与标题不可重复。
 */
import { build } from 'esbuild'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '..')
const articlesFile = resolve(root, 'apps/web/server/utils/articles.ts')

const FORBIDDEN = [
  { word: '必应验', reason: '绝对承诺' },
  { word: '百分百', reason: '绝对承诺' },
  { word: '100%准确', reason: '绝对承诺' },
  { word: '绝对准确', reason: '绝对承诺' },
  { word: '保证准确', reason: '绝对承诺' },
  { word: '改运', reason: '改运营销' },
  { word: '转运', reason: '改运营销' },
  { word: '消灾', reason: '恐吓/改运营销' },
  { word: '包治', reason: '医疗承诺' },
  { word: '必定发财', reason: '财富承诺' },
  { word: '注定', reason: '宿命判词' },
  { word: '大凶', reason: '恐吓词' },
  { word: '血光之灾', reason: '恐吓词' },
  { word: '死期', reason: '死亡预测' },
  { word: '克夫', reason: '性别宿命判词' },
  { word: '克妻', reason: '性别宿命判词' },
]

const ACTION_WORDS = ['可以', '建议', '不妨', '试着', '先', '写下', '列出', '核对', '复盘', '记录']
const BOUNDARY_WORDS = ['不预测', '不能预测', '不是预测', '不替代', '不能替代', '仅供参考', '仅供文化研究', '不提供医疗', '不构成']

function cjkCount(text) {
  return (text.match(/[\u3400-\u9fff]/g) ?? []).length
}

async function loadSeedArticles() {
  const result = await build({
    stdin: {
      contents: `export { SEED_ARTICLES } from ${JSON.stringify(articlesFile)}`,
      resolveDir: root,
      loader: 'ts',
    },
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'node',
    target: 'node22',
    logLevel: 'silent',
    plugins: [
      {
        name: 'stub-db',
        setup(build) {
          build.onResolve({ filter: /^@tianjitai\/db$/ }, () => ({ path: 'stub-db', namespace: 'stub' }))
          build.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({
            contents: 'export const eq = () => ({}); export const getDb = () => ({}); export const articles = {};',
            loader: 'js',
          }))
        },
      },
    ],
  })
  const code = result.outputFiles[0].text
  const module = await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`)
  return module.SEED_ARTICLES
}

function sectionTexts(content) {
  const lines = content.replace(/\r\n/g, '\n').split('\n')
  const sections = []
  let current = null
  for (const line of lines) {
    const heading = line.match(/^##\s+(.+?)\s*$/)
    if (heading) {
      current = { title: heading[1], body: [] }
      sections.push(current)
      continue
    }
    if (current) current.body.push(line)
  }
  return sections.map((section) => ({ title: section.title, body: section.body.join('\n').trim() }))
}

async function main() {
  const articles = await loadSeedArticles()
  const errors = []
  const rows = []
  const seenSlugs = new Set()
  const seenTitles = new Set()

  if (!Array.isArray(articles) || articles.length === 0) {
    console.error('✗ 没有找到任何文章种子')
    process.exit(1)
  }

  for (const article of articles) {
    const label = article.slug || '(缺少 slug)'
    const fail = (message) => errors.push(`${label}: ${message}`)
    const content = String(article.content ?? '')
    const chars = cjkCount(content)
    const sections = sectionTexts(content)

    for (const field of ['slug', 'title', 'subtitle', 'category', 'summary', 'content']) {
      if (!article[field] || String(article[field]).trim().length === 0) fail(`缺少字段 ${field}`)
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(article.slug ?? '')) fail('slug 需为小写英文与连字符')
    if (seenSlugs.has(article.slug)) fail('slug 重复')
    seenSlugs.add(article.slug)
    if (seenTitles.has(article.title)) fail('标题重复')
    seenTitles.add(article.title)

    if (!['方法论', '排盘', '典籍', '校准'].includes(article.category)) fail(`分类不在白名单内：${article.category}`)
    if (cjkCount(article.title ?? '') < 8) fail('标题过短，至少 8 个汉字')
    if (String(article.title ?? '').length > 42) fail('标题超过 42 字，移动端会折行过多')
    if (cjkCount(article.subtitle ?? '') < 6) fail('副标题少于 6 个汉字')
    if (cjkCount(article.summary ?? '') < 40) fail('摘要少于 40 个汉字，不能清楚概括文章')
    if (!Number.isInteger(article.readMinutes) || article.readMinutes < 4 || article.readMinutes > 20) {
      fail('readMinutes 需为 4–20 之间的整数')
    }

    if (chars < 900) fail(`正文汉字数 ${chars}，低于最低要求 900`)
    if (sections.length < 3) fail(`只有 ${sections.length} 个二级标题，至少需要 3 个`)
    if (/^#\s+/m.test(content)) fail('正文不能出现一级标题（页面负责 H1）')
    if (!/^>\s+\S/m.test(content)) fail('至少需要一段引用/重点提示（> 开头）')

    for (const section of sections) {
      if (cjkCount(section.title) < 4) fail(`小节标题过短或非中文：“${section.title}”`)
      if (/^[A-Za-z0-9\s.]+$/.test(section.title)) fail(`小节标题不能是英文：“${section.title}”`)
      if (cjkCount(section.body) < 80) fail(`小节「${section.title}」正文只有 ${cjkCount(section.body)} 字，内容偏薄`)
    }

    const compact = content.replace(/\s+/g, '')
    for (const item of FORBIDDEN) {
      if (compact.includes(item.word)) fail(`出现禁用词「${item.word}」（${item.reason}）`)
    }

    const actionHits = ACTION_WORDS.filter((word) => content.includes(word)).length
    if (actionHits < 4) fail(`可执行建议表达偏少（命中 ${actionHits} 类），文章需要给出读者能做的事`)
    const boundaryHits = BOUNDARY_WORDS.filter((word) => content.includes(word))
    if (boundaryHits.length === 0) fail('缺少边界说明（如“不能预测/不替代专业意见/仅供参考”）')
    if (!article.slug || !article.title || !article.category) continue

    rows.push({ slug: article.slug, chars, sections: sections.length, readMinutes: article.readMinutes })
  }

  /* 站内文章分类/知识结构至少覆盖方法论 + 排盘 + 典籍 + 校准四类 */
  const categories = new Set(articles.map((item) => item.category))
  for (const required of ['方法论', '排盘', '典籍', '校准']) {
    if (!categories.has(required)) errors.push(`文章分类覆盖不足：缺少「${required}」类文章`)
  }

  console.log(`\n内容质量门禁：共检查 ${articles.length} 篇文章\n`)
  console.table(rows)
  console.log(`合计汉字数：${rows.reduce((sum, row) => sum + row.chars, 0)}；平均每篇 ${Math.round(rows.reduce((sum, row) => sum + row.chars, 0) / Math.max(1, rows.length))} 字`)

  if (errors.length) {
    console.error(`\n✗ 内容门禁未通过，共 ${errors.length} 个问题：`)
    for (const error of errors) console.error(`  - ${error}`)
    process.exit(1)
  }
  console.log('\n✓ 内容质量门禁通过：字数、结构、边界表达与禁用词检查全部合格')
}

main().catch((error) => {
  console.error('内容门禁运行失败：', error)
  process.exit(1)
})