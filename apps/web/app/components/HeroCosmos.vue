<template>
  <div ref="rootRef" class="hero-cosmos" :class="{ 'is-3d-ready': threeReady }" aria-hidden="true">
    <LazyHeroCosmos3D
      v-if="show3d"
      @ready="on3dReady"
      @unavailable="on3dUnavailable"
    />
    <div class="hero-cosmos__scene">
      <div class="hero-cosmos__art">
        <picture class="hero-cosmos__picture">
          <source
            type="image/avif"
            srcset="/images/xuanqiong-hero-960.avif 960w, /images/xuanqiong-hero-1600.avif 1600w, /images/xuanqiong-hero.avif 2047w"
            sizes="(max-width: 980px) 100vw, 72vw"
          />
          <source
            type="image/webp"
            srcset="/images/xuanqiong-hero-960.webp 960w, /images/xuanqiong-hero-1600.webp 1600w, /images/xuanqiong-hero.webp 2047w"
            sizes="(max-width: 980px) 100vw, 72vw"
          />
          <img
            class="hero-cosmos__img"
            src="/images/xuanqiong-hero-1600.webp"
            width="2047"
            height="1152"
            alt=""
            fetchpriority="high"
            decoding="async"
          />
        </picture>
      </div>
      <div class="hero-cosmos__halo"></div>
      <div class="hero-cosmos__orbit hero-cosmos__orbit--a"></div>
      <div class="hero-cosmos__orbit hero-cosmos__orbit--b"></div>
      <div class="hero-cosmos__orbit hero-cosmos__orbit--c"></div>
      <span
        v-for="dot in dust"
        :key="dot.i"
        class="hero-cosmos__dust"
        :style="dot.style"
      ></span>
    </div>
    <div class="hero-cosmos__veil"></div>
  </div>
</template>

<script setup lang="ts">
const rootRef = ref<HTMLDivElement | null>(null)
const show3d = ref(false)
const threeReady = ref(false)
let loadTimer = 0
let idleHandle = 0
let loadCancelled = false

function canUseWebGL() {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')))
  } catch {
    return false
  }
}

function on3dReady() {
  threeReady.value = true
}

function on3dUnavailable() {
  threeReady.value = false
  show3d.value = false
}

// 固定分布的星尘（避免 SSR/CSR 不一致）：金、朱砂、青玉三色，缓慢漂浮闪烁
const dust = Array.from({ length: 16 }, (_, i) => {
  const left = 44 + ((i * 37 + 11) % 52)
  const top = 8 + ((i * 29 + 7) % 74)
  const size = i % 5 === 0 ? 3 : 1.4 + (i % 3) * 0.6
  const colors = ['#f0d39a', '#f08a6d', '#8fe0cf']
  return {
    i,
    style: {
      left: `${left}%`,
      top: `${top}%`,
      width: `${size}px`,
      height: `${size}px`,
      background: colors[i % colors.length]!,
      boxShadow: `0 0 ${size * 4}px ${colors[i % colors.length]!}`,
      animationDelay: `-${(i * 1.7) % 9}s`,
      animationDuration: `${7 + (i % 6) * 1.4}s`,
      '--dust-x': `${(i % 2 === 0 ? 1 : -1) * (8 + (i % 4) * 4)}px`,
      '--dust-y': `${-12 - (i % 5) * 4}px`,
    } as Record<string, string>,
  }
})

let hero: HTMLElement | null = null
let reduceMotion = false
let pendingEvent: PointerEvent | null = null
let rafId = 0

function applyPointer(event: PointerEvent) {
  if (reduceMotion || event.pointerType === 'touch' || !hero || !rootRef.value) return
  const rect = hero.getBoundingClientRect()
  if (!rect.width || !rect.height) return
  const nx = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width - 0.5) * 2))
  const ny = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height - 0.5) * 2))
  const el = rootRef.value
  el.style.setProperty('--hero-ry', `${(nx * 2.4).toFixed(2)}deg`)
  el.style.setProperty('--hero-rx', `${(-ny * 1.8).toFixed(2)}deg`)
  el.style.setProperty('--hero-shift-x', `${(-nx * 10).toFixed(1)}px`)
  el.style.setProperty('--hero-shift-y', `${(-ny * 7).toFixed(1)}px`)
  el.style.setProperty('--hero-orbit-x', `${(nx * 14).toFixed(1)}px`)
  el.style.setProperty('--hero-orbit-y', `${(ny * 10).toFixed(1)}px`)
  el.style.setProperty('--hero-dust-x', `${(nx * 18).toFixed(1)}px`)
  el.style.setProperty('--hero-dust-y', `${(ny * 12).toFixed(1)}px`)
}

// 指针事件合帧到 rAF，120Hz 鼠标也不会每帧多次写样式
function onPointerMove(event: PointerEvent) {
  pendingEvent = event
  if (rafId) return
  rafId = window.requestAnimationFrame(() => {
    rafId = 0
    if (pendingEvent) {
      const next = pendingEvent
      pendingEvent = null
      applyPointer(next)
    }
  })
}

function resetTilt() {
  if (rafId) {
    window.cancelAnimationFrame(rafId)
    rafId = 0
  }
  pendingEvent = null
  const el = rootRef.value
  if (!el) return
  for (const name of ['--hero-ry', '--hero-rx', '--hero-shift-x', '--hero-shift-y', '--hero-orbit-x', '--hero-orbit-y', '--hero-dust-x', '--hero-dust-y']) {
    el.style.removeProperty(name)
  }
}

onMounted(() => {
  reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  hero = rootRef.value?.closest('.home-hero') as HTMLElement | null
  if (!hero) return
  hero.addEventListener('pointermove', onPointerMove, { passive: true })
  hero.addEventListener('pointerleave', resetTilt, { passive: true })
  if (reduceMotion || !canUseWebGL()) return

  // 首屏先用静态主视觉占位，随后按需加载真实 WebGL 3D 场景并在就绪后淡入
  const mount3d = () => {
    if (loadCancelled) return
    show3d.value = true
  }
  const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback
  if (typeof ric === 'function') {
    idleHandle = ric(mount3d, { timeout: 700 })
  } else {
    loadTimer = window.setTimeout(mount3d, 280)
  }
})

onBeforeUnmount(() => {
  loadCancelled = true
  if (rafId) window.cancelAnimationFrame(rafId)
  if (loadTimer) window.clearTimeout(loadTimer)
  const cancelIdle = (window as unknown as { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback
  if (idleHandle && typeof cancelIdle === 'function') cancelIdle(idleHandle)
  if (!hero) return
  hero.removeEventListener('pointermove', onPointerMove)
  hero.removeEventListener('pointerleave', resetTilt)
})
</script>
