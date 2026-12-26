export type AugurTheme = 'dark'

/**
 * Augur 现在只保留「玄穹观星台」暗夜主题：theme-dark.css 与 xuanqiong.css 常驻加载，
 * 避免 SPA 路由切换时 unhead 把 link[media] 重置回 not all 导致报告页回退到旧纸笺样式。
 */
export function useTheme() {
  const theme = useState<AugurTheme>('augur-theme', () => 'dark')

  function apply(_next: AugurTheme = 'dark', _persist = false) {
    theme.value = 'dark'
    if (!import.meta.client) return
    document.documentElement.dataset.theme = 'dark'
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    if (meta) meta.content = '#050812'
  }

  function init() {
    if (!import.meta.client) return
    apply('dark', false)
  }

  function toggle() {
    apply('dark', false)
  }

  return { theme, init, apply, toggle }
}
