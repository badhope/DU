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
    console.error('[Augur] 古籍语料读取器初始化失败：', error)
  }

  seedArticlesIfNeeded()

  if (
    process.env.NODE_ENV === 'production' &&
    !process.env.BETTER_AUTH_SECRET &&
    !process.env.AUGUR_AUTH_SECRET
  ) {
    console.warn('[Augur] 警告：生产环境未设置 BETTER_AUTH_SECRET，请立即配置强随机密钥。')
  }
  if (process.env.NODE_ENV === 'production' && !process.env.AUGUR_ENCRYPTION_KEY) {
    console.warn('[Augur] 警告：生产环境未设置 AUGUR_ENCRYPTION_KEY，出生信息与报告仍在使用开发默认密钥。')
  }

  nitroApp.hooks.hook('error', (error) => {
    console.error('[Augur] 未处理错误：', error instanceof Error ? error.message : error)
  })

  // better-auth 的模块图较大，首请求加载会阻塞数秒；listen 后立刻在后台预热（不阻塞启动与健康检查）
  const warmTimer = setTimeout(() => {
    const startedAt = Date.now()
    import('../utils/auth')
      .then(({ warmAuth }) => warmAuth())
      .then(() => console.info(`[Augur] 认证模块预热完成（${Date.now() - startedAt}ms）`))
      .catch((error) => console.warn('[Augur] 认证模块预热失败：', error instanceof Error ? error.message : error))
  }, 100)
  warmTimer.unref?.()
})