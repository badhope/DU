<template>
  <div ref="rootRef" class="hero-cosmos" aria-hidden="true">
    <div class="hero-cosmos__scene">
      <div class="hero-cosmos__art"></div>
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

function onPointerMove(event: PointerEvent) {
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

function resetTilt() {
  const el = rootRef.value
  if (!el) return
  for (const name of ['--hero-ry', '--hero-rx', '--hero-shift-x', '--hero-shift-y', '--hero-orbit-x', '--hero-orbit-y', '--hero-dust-x', '--hero-dust-y']) {
    el.style.removeProperty(name)
  }
}

onMounted(() => {
  reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches || window.matchMedia('(hover: none)').matches
  hero = rootRef.value?.closest('.home-hero') as HTMLElement | null
  if (!hero) return
  hero.addEventListener('pointermove', onPointerMove, { passive: true })
  hero.addEventListener('pointerleave', resetTilt, { passive: true })
})

onBeforeUnmount(() => {
  if (!hero) return
  hero.removeEventListener('pointermove', onPointerMove)
  hero.removeEventListener('pointerleave', resetTilt)
})
</script>
