import { installCorpusReader } from '../utils/corpus'
import { seedArticlesIfNeeded } from '../utils/articles'

/**
 * Nitro 启动钩子：
 * 1. 注入服务端古籍读取器（SSR 章节页、报告引文检索都依赖它）；
 * 2. 首次启动时写入站内文章；
 * 3. 输出启动摘要，方便部署时一眼确认运行模式。
 */
export default defineNitroPlugin((nitroApp) => {
  try {
    installCorpusReader()
  } catch (error) {
    console.error('[天机台] 古籍语料读取器初始化失败：', error)
  }

  seedArticlesIfNeeded()

  if (
    process.env.NODE_ENV === 'production' &&
    !process.env.BETTER_AUTH_SECRET &&
    !process.env.TIANJITAI_AUTH_SECRET
  ) {
    console.warn('[天机台] 警告：生产环境未设置 BETTER_AUTH_SECRET，请立即配置强随机密钥。')
  }
  if (process.env.NODE_ENV === 'production' && !process.env.TIANJITAI_ENCRYPTION_KEY) {
    console.warn('[天机台] 警告：生产环境未设置 TIANJITAI_ENCRYPTION_KEY，出生信息与报告仍在使用开发默认密钥。')
  }

  nitroApp.hooks.hook('error', (error) => {
    console.error('[天机台] 未处理错误：', error instanceof Error ? error.message : error)
  })
})