/**
 * 全站导航抽屉与命令面板的跨组件开关。
 * 使用 useState 保证 SSR 下按请求隔离，不会在不同请求之间串状态。
 */
export function useNavDrawer() {
  const open = useState<boolean>('augur-nav-drawer', () => false)
  return {
    open,
    openDrawer: () => {
      open.value = true
    },
    closeDrawer: () => {
      open.value = false
    },
  }
}

export function useCommandPalette() {
  const open = useState<boolean>('augur-command-palette', () => false)
  return {
    open,
    openPalette: () => {
      open.value = true
    },
    closePalette: () => {
      open.value = false
    },
  }
}
