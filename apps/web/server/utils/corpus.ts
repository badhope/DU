import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { setCorpusReader } from '@tianjitai/core'

let installed = false
let cachedRoot: string | null = null

function findPublicRoot(): string {
  const candidates: string[] = []
  if (process.env.TIANJITAI_PUBLIC_DIR) candidates.push(resolve(process.env.TIANJITAI_PUBLIC_DIR))

  // 从 cwd 与当前模块位置分别向上找，覆盖 dev / workspace / .output 三种启动方式
  const starts = [process.cwd()]
  try {
    starts.push(dirname(fileURLToPath(import.meta.url)))
  } catch {
    /* 忽略非 file URL 环境 */
  }
  for (const start of starts) {
    let dir = start
    for (let depth = 0; depth < 8; depth++) {
      candidates.push(join(dir, 'public'))
      candidates.push(join(dir, 'apps', 'web', 'public'))
      candidates.push(join(dir, '.output', 'public'))
      candidates.push(join(dir, 'apps', 'web', '.output', 'public'))
      const parent = dirname(dir)
      if (parent === dir) break
      dir = parent
    }
  }

  for (const candidate of candidates) {
    if (existsSync(join(candidate, 'corpus', 'manifest.json'))) return candidate
  }
  throw new Error('找不到古籍语料目录：请确认 apps/web/public/corpus 存在，或设置 TIANJITAI_PUBLIC_DIR')
}

export function getPublicRoot(): string {
  cachedRoot ??= findPublicRoot()
  return cachedRoot
}

/** Nitro 启动时调用一次：让 @tianjitai/core 的检索、章节阅读走服务端文件读取 */
export function installCorpusReader(): void {
  if (installed) return
  const root = getPublicRoot()
  setCorpusReader(async (rel: string) => {
    const target = resolve(root, rel)
    const rootWithSep = root.endsWith('/') ? root : `${root}/`
    if (target !== root && !target.startsWith(rootWithSep)) {
      throw new Error('语料路径越界')
    }
    try {
      return await readFile(target, 'utf8')
    } catch {
      return null
    }
  })
  installed = true
}