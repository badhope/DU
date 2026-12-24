export type TianjitaiTheme = 'light' | 'dark'

const STORAGE_KEY = 'tianjitai-theme'
const DARK_CSS_ID = 'theme-dark'

function syncThemeStylesheet(theme: TianjitaiTheme) {
  if (!import.meta.client) return
  const existing = document.getElementById(DARK_CSS_ID)
  if (existing) {
    existing.setAttribute('media', theme === 'dark' ? 'all' : 'not all')
  } else if (theme === 'dark') {
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = '/theme-dark.css'
    link.id = DARK_CSS_ID
    link.media = 'all'
    document.head.appendChild(link)
  }
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  if (meta) meta.content = theme === 'dark' ? '#070c19' : '#f6f0e3'
}

export function useTheme() {
  const theme = useState<TianjitaiTheme>('tianjitai-theme', () => 'light')

  function apply(next: TianjitaiTheme, persist = true) {
    theme.value = next
    if (!import.meta.client) return
    document.documentElement.dataset.theme = next
    syncThemeStylesheet(next)
    if (persist) {
      try {
        localStorage.setItem(STORAGE_KEY, next)
      } catch {
        /* 隐私模式禁用 localStorage 时忽略，不影响当前会话 */
      }
    }
  }

  function init() {
    if (!import.meta.client) return
    let saved: TianjitaiTheme = 'light'
    try {
      saved = localStorage.getItem(STORAGE_KEY) === 'dark' ? 'dark' : 'light'
    } catch {
      saved = 'light'
    }
    apply(saved, false)
    // 资源全部就绪后再校准一次，兜底水合晚于首帧改写样式表属性的情况
    if (document.readyState !== 'complete') {
      window.addEventListener('load', () => apply(saved, false), { once: true })
    }
    if (typeof window.requestAnimationFrame === 'function') {
      window.requestAnimationFrame(() => apply(saved, false))
    }
  }

  function toggle() {
    apply(theme.value === 'light' ? 'dark' : 'light')
  }

  return { theme, init, apply, toggle }
}