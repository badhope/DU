<script setup lang="ts">
import { isAdminUser } from '~/composables/useCurrentUser'
import { NAV_GROUPS, UTILITY_NAV, isNavItemActive } from '~/utils/navigation'

const route = useRoute()
const { user } = useCurrentUser()
const { theme, toggle: toggleTheme } = useTheme()
const { open, closeDrawer } = useNavDrawer()
const closeBtn = ref<HTMLButtonElement | null>(null)
const drawerRef = ref<HTMLElement | null>(null)

let previousOverflow = ''
let previousFocus: HTMLElement | null = null

function trapFocus(event: KeyboardEvent) {
  const root = drawerRef.value
  if (!root) return
  const focusables = Array.from(
    root.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'),
  ).filter((el) => el.offsetParent !== null)
  if (!focusables.length) return
  const first = focusables[0]!
  const last = focusables[focusables.length - 1]!
  const active = document.activeElement as HTMLElement | null
  if (event.shiftKey) {
    if (!active || active === first || !root.contains(active)) {
      event.preventDefault()
      last.focus()
    }
  } else if (!active || active === last || !root.contains(active)) {
    event.preventDefault()
    first.focus()
  }
}

function onKeydown(event: KeyboardEvent) {
  if (!open.value) return
  if (event.key === 'Escape') {
    closeDrawer()
    return
  }
  if (event.key === 'Tab') trapFocus(event)
}

watch(open, async (isOpen) => {
  if (typeof document === 'undefined') return
  if (isOpen) {
    previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    await nextTick()
    closeBtn.value?.focus()
  } else {
    document.body.style.overflow = previousOverflow
    if (previousFocus && previousFocus.isConnected) previousFocus.focus({ preventScroll: true })
    previousFocus = null
  }
})

watch(
  () => route.fullPath,
  () => {
    if (open.value) closeDrawer()
  },
)

onMounted(() => document.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKeydown)
  if (typeof document !== 'undefined') document.body.style.overflow = previousOverflow
})

const themeLabel = computed(() => (theme.value === 'dark' ? '切换到浅色模式' : '切换到暗色模式'))
</script>

<template>
  <Teleport to="body">
    <Transition name="drawer-fade">
      <div v-if="open" class="mobile-drawer-layer" @pointerdown.self="closeDrawer">
        <Transition name="drawer-slide" appear>
          <aside
            ref="drawerRef"
            id="site-mobile-drawer"
            class="mobile-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="全站目录"
            @pointerdown.stop
          >
            <header class="drawer-head">
              <NuxtLink to="/" class="brand" @click="closeDrawer">
                <span class="brand-seal">A</span>
                <span class="brand-text">
                  <span class="brand-name">Augur</span>
                  <span class="brand-sub">观兆问事</span>
                </span>
              </NuxtLink>
              <button ref="closeBtn" type="button" class="drawer-close" aria-label="关闭目录" @click="closeDrawer">
                <AugurIcon name="close" />
              </button>
            </header>

            <div class="drawer-scroll">
              <p class="drawer-intro">四组目录，从问一件事到翻回原文。</p>

              <section v-for="group in NAV_GROUPS" :key="group.id" class="drawer-group">
                <div class="drawer-group-head">
                  <span class="drawer-group-glyph">{{ group.glyph }}</span>
                  <div>
                    <h2>{{ group.label }}</h2>
                    <p>{{ group.tagline }}</p>
                  </div>
                </div>
                <div class="drawer-links">
                  <NuxtLink
                    v-for="item in group.items"
                    :key="item.id"
                    :to="item.to"
                    class="drawer-link"
                    :class="{ active: isNavItemActive(item, route.path, route.query) }"
                    @click="closeDrawer"
                  >
                    <span class="drawer-link-glyph">{{ item.glyph }}</span>
                    <span class="drawer-link-copy">
                      <strong>{{ item.label }}</strong>
                      <span>{{ item.desc }}</span>
                    </span>
                    <AugurIcon name="arrow" class="drawer-link-arrow" />
                  </NuxtLink>
                </div>
              </section>

              <section class="drawer-group drawer-group-utility">
                <div class="drawer-group-head">
                  <span class="drawer-group-glyph">我</span>
                  <div>
                    <h2>我的</h2>
                    <p>记录、档案与站点说明</p>
                  </div>
                </div>
                <div class="drawer-links">
                  <NuxtLink
                    v-for="item in UTILITY_NAV"
                    :key="item.id"
                    :to="item.to"
                    class="drawer-link drawer-link-compact"
                    :class="{ active: route.path === item.to }"
                    @click="closeDrawer"
                  >
                    <span class="drawer-link-glyph">{{ item.glyph }}</span>
                    <span class="drawer-link-copy">
                      <strong>{{ item.label }}</strong>
                      <span>{{ item.desc }}</span>
                    </span>
                    <AugurIcon name="arrow" class="drawer-link-arrow" />
                  </NuxtLink>
                  <NuxtLink
                    v-if="isAdminUser(user)"
                    to="/admin"
                    class="drawer-link drawer-link-compact"
                    @click="closeDrawer"
                  >
                    <span class="drawer-link-glyph">管</span>
                    <span class="drawer-link-copy">
                      <strong>运营后台</strong>
                      <span>用户、角色与运行观测</span>
                    </span>
                    <AugurIcon name="arrow" class="drawer-link-arrow" />
                  </NuxtLink>
                </div>
              </section>
            </div>

            <footer class="drawer-foot">
              <template v-if="user">
                <NuxtLink to="/me" class="drawer-user" @click="closeDrawer">
                  <span class="user-avatar">{{ user.name.slice(0, 1) }}</span>
                  <span>
                    <strong>{{ user.name }}</strong>
                    <small>进入我的档案</small>
                  </span>
                </NuxtLink>
              </template>
              <template v-else>
                <div class="drawer-auth">
                  <NuxtLink to="/login" class="btn btn-outline btn-sm" @click="closeDrawer">登录</NuxtLink>
                  <NuxtLink to="/login?mode=register" class="btn btn-primary btn-sm" @click="closeDrawer">注册</NuxtLink>
                </div>
              </template>
              <button type="button" class="drawer-theme" :aria-label="themeLabel" @click="toggleTheme">
                <AugurIcon :name="theme === 'dark' ? 'sun' : 'moon'" />
                {{ theme === 'dark' ? '浅色' : '暗色' }}
              </button>
            </footer>
          </aside>
        </Transition>
      </div>
    </Transition>
  </Teleport>
</template>