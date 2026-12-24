import { defineConfig, devices } from '@playwright/test'

/**
 * 浏览器测试配置。
 *
 * 截图用例（@screenshots）默认排除：它会把 PNG 写回 docs/screenshots/，
 * 而 Chromium 的文字抗锯齿在不同运行之间会有 1–2 像素的抖动，每次跑测试都
 * 弄脏工作树。需要更新展示图时显式跑 `npm run screenshots`。
 */
export default defineConfig({
  testDir: './e2e',
  // backend.spec.ts 需要真实 tianji serve，单独用 playwright.backend.config.ts 跑
  testIgnore: /backend\.spec\.ts/,
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: 'list',
  grepInvert: process.env.DU_INCLUDE_SCREENSHOTS ? undefined : /@screenshots/,
  use: {
    baseURL: 'http://127.0.0.1:4174',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    ...devices['Desktop Chrome'],
    // 本地无 Playwright 自带 Chromium 时可通过 DU_CHROMIUM_PATH 指向系统浏览器
    ...(process.env.DU_CHROMIUM_PATH ? { launchOptions: { executablePath: process.env.DU_CHROMIUM_PATH } } : {}),
  },
  webServer: {
    // 直接调用本地 vite 的 JS 入口：不依赖 pnpm/npx 的脚本策略，
    // 也避免 pnpm 11 因 esbuild 构建脚本未批准而直接退出。
    command: 'node ./node_modules/vite/bin/vite.js --host 127.0.0.1 --port 4174 --strictPort',
    url: 'http://127.0.0.1:4174',
    reuseExistingServer: false,
    timeout: 120_000,
  },
})
