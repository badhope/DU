import { readFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { serve } from '@hono/node-server'
import { setCorpusReader } from '@tianjitai/core'
import { app } from './app.ts'
import { getAdvisorAgent, agentModelId } from './agents.ts'

function findPublicDir(): string | null {
  const envDir = process.env.TIANJITAI_PUBLIC_DIR?.trim()
  const candidates: string[] = []
  if (envDir) candidates.push(resolve(envDir))
  const here = dirname(fileURLToPath(import.meta.url))
  candidates.push(resolve(here, '../../web/public'))
  candidates.push(resolve(process.cwd(), 'apps/web/public'))
  candidates.push(resolve(process.cwd(), '../web/public'))
  for (const dir of candidates) {
    if (existsSync(join(dir, 'corpus', 'manifest.json'))) return dir
  }
  return null
}

const publicDir = findPublicDir()
if (publicDir) {
  setCorpusReader(async (relPath) => {
    try {
      return await readFile(join(publicDir, 'corpus', relPath), 'utf8')
    } catch {
      try {
        return await readFile(join(publicDir, relPath), 'utf8')
      } catch {
        return null
      }
    }
  })
} else {
  console.warn('[tianjitai-agent] 未找到语料目录（apps/web/public/corpus），古籍检索工具将返回空结果。')
}

const port = Number(process.env.TIANJITAI_AGENT_PORT || process.env.PORT || 3100)
const host = process.env.TIANJITAI_AGENT_HOST || '127.0.0.1'

serve({ fetch: app.fetch, port, hostname: host }, (info) => {
  console.log(`[tianjitai-agent] 天机台 AI 会诊模块已启动：http://${host}:${info.port}`)
  const ready = Boolean(getAdvisorAgent())
  console.log(`[tianjitai-agent] 模式：${ready ? `Mastra (${agentModelId})` : '本地规则（未配置模型）'}`)
})