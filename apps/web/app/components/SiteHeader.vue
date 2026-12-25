<script setup lang="ts">
import { NAV_GROUPS, isGroupActive, isNavItemActive } from '~/utils/navigation'

const route = useRoute()
const { user, refresh } = useCurrentUser()
const { theme, toggle } = useTheme()
const { openDrawer } = useNavDrawer()
const { openPalette } = useCommandPalette()

const headerRef = ref<HTMLElement | null>(null)
const openGroup = ref<string | null>(null)
// 悬浮已展开时，第一次点击先把菜单“按住”，第二次点击才收起；避免鼠标点击触发 hover 后被立刻关掉。
const hoverOpened = ref(false)
const themeLabel = computed(() => (theme.value === 'dark' ? '切换到浅色模式' : '切换到暗色模式'))

function closeGroup() {
  openGroup.value = null
  hoverOpened.value = false
}

function toggleGroup(id: string) {
  if (openGroup.value !== id) {
    openGroup.value = id
    hoverOpened.value = false
    return
  }
  if (hoverOpened.value) {
    hoverOpened.value = false
    return
  }
  closeGroup()
}

function hoverOpen(id: string) {
  if (typeof window !== 'undefined' && window.matchMedia('(hover: hover)').matches) {
    openGroup.value = id
    hoverOpened.value = true
  }
}

function hoverClose() {
  if (typeof window !== 'undefined' && window.matchMedia('(hover: hover)').matches) {
    closeGroup()
  }
}

function onDocumentPointerDown(event: PointerEvent) {
  if (!openGroup.value) return
  const target = event.target as Node | null
  if (target && headerRef.value?.contains(target)) return
  closeGroup()
}

function onDocumentKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') closeGroup()
}

function onWindowScroll() {
  if (openGroup.value) closeGroup()
}

watch(
  () => route.fullPath,
  () => {
    closeGroup()
  },
)

onMounted(() => {
  if (!user.value) refresh().catch(() => {})
  document.addEventListener('pointerdown', onDocumentPointerDown)
  document.addEventListener('keydown', onDocumentKeydown)
  window.addEventListener('scroll', onWindowScroll, { passive: true })
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onDocumentPointerDown)
  document.removeEventListener('keydown', onDocumentKeydown)
  window.removeEventListener('scroll', onWindowScroll)
})
</script>

<template>
  <header ref="headerRef" class="site-header">
    <div class="container">
      <NuxtLink to="/" class="brand" aria-label="Augur 首页">
        <span class="brand-seal">A</span>
        <span class="brand-text">
          <span class="brand-name">Augur</span>
          <span class="brand-sub">观兆问事</span>
        </span>
      </NuxtLink>

      <nav class="main-nav" aria-label="主导航">
        <div
          v-for="group in NAV_GROUPS"
          :key="group.id"
          class="nav-group"
          :class="{ 'is-open': openGroup === group.id, 'is-active': isGroupActive(group, route.path, route.query) }"
          @mouseenter="hoverOpen(group.id)"
          @mouseleave="hoverClose"
        >
          <button
            type="button"
            class="nav-group-trigger"
            :aria-expanded="openGroup === group.id"
            aria-haspopup="true"
            @click="toggleGroup(group.id)"
          >
            <span class="nav-group-label">{{ group.label }}</span>
            <AugurIcon name="chevron" class="nav-chevron" />
          </button>

          <div v-if="openGroup === group.id" class="nav-panel" role="menu" :aria-label="`${group.label}导航`">
              <div class="nav-panel-head">
                <span class="nav-panel-glyph">{{ group.glyph }}</span>
                <div>
                  <strong>{{ group.label }}</strong>
                  <span>{{ group.tagline }}</span>
                </div>
              </div>
              <div class="nav-panel-list">
                <NuxtLink
                  v-for="item in group.items"
                  :key="item.id"
                  :to="item.to"
                  class="nav-panel-item"
                  :class="{ active: isNavItemActive(item, route.path, route.query) }"
                  role="menuitem"
                >
                  <span class="nav-item-glyph">{{ item.glyph }}</span>
                  <span class="nav-item-copy">
                    <strong>{{ item.label }}</strong>
                    <span>{{ item.desc }}</span>
                  </span>
                  <AugurIcon name="arrow" class="nav-item-arrow" />
                </NuxtLink>
              </div>
            </div>
        </div>

        <NuxtLink
          v-if="isAdminUser(user)"
          to="/admin"
          class="nav-direct-link"
          :class="{ active: route.path.startsWith('/admin') }"
        >
          后台
        </NuxtLink>
      </nav>

      <div class="header-actions">
        <button
          type="button"
          class="nav-search-btn"
          aria-label="快速查找页面、词条与典籍"
          title="快速查找（/ 或 ⌘K）"
          @click="openPalette()"
        >
          <AugurIcon name="search" />
          <span class="nav-search-label">快速查找</span>
          <kbd>/</kbd>
        </button>

        <button
          type="button"
          class="theme-toggle"
          :aria-label="themeLabel"
          :title="themeLabel"
          @click="toggle"
        >
          <AugurIcon :name="theme === 'dark' ? 'sun' : 'moon'" />
        </button>

        <NuxtLink v-if="user" to="/me" class="user-pill" title="进入我的">
          <span class="user-avatar">{{ user.name.slice(0, 1) }}</span>
          <span class="user-name">{{ user.name }}</span>
        </NuxtLink>
        <template v-else>
          <NuxtLink to="/login" class="btn btn-outline btn-sm header-login">登录</NuxtLink>
          <NuxtLink to="/login?mode=register" class="btn btn-primary btn-sm header-register">注册</NuxtLink>
        </template>

        <button
          type="button"
          class="mobile-menu-btn"
          aria-label="打开全站目录"
          aria-controls="site-mobile-drawer"
          @click="openDrawer()"
        >
          <AugurIcon name="menu" />
          <span>目录</span>
        </button>
      </div>
    </div>
  </header>
</template>