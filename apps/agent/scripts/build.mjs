import { build } from 'esbuild'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '..')

await build({
  entryPoints: [resolve(root, 'src/server.ts')],
  outfile: resolve(root, 'dist/server.mjs'),
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  sourcemap: true,
  legalComments: 'none',
  banner: {
    js: "import { createRequire as __tianjiCreateRequire } from 'node:module'; const require = __tianjiCreateRequire(import.meta.url);",
  },
  external: ['better-sqlite3'],
  logLevel: 'info',
})

console.log('[tianji-agent] 构建完成：dist/server.mjs')