<template>
  <div ref="rootRef" class="celestial-backdrop" aria-hidden="true">
    <!-- 浅色：宣纸天际、日轮、云带与水墨远山 -->
    <div class="sky-wash"></div>
    <div class="sun-orbit">
      <span class="sun-ring"></span>
      <span class="sun-disc"></span>
    </div>

    <svg class="ink-mountains" viewBox="0 0 1440 620" preserveAspectRatio="xMidYMax slice">
      <defs>
        <linearGradient id="mtFar" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#b9cdc2" stop-opacity="0.55" />
          <stop offset="100%" stop-color="#eee6d4" stop-opacity="0" />
        </linearGradient>
        <linearGradient id="mtMid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#8fae9f" stop-opacity="0.55" />
          <stop offset="100%" stop-color="#e8dfcc" stop-opacity="0.08" />
        </linearGradient>
        <linearGradient id="mtNear" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#5f8475" stop-opacity="0.58" />
          <stop offset="100%" stop-color="#d8d0bb" stop-opacity="0.12" />
        </linearGradient>
      </defs>
      <g class="mountain-layer layer-far">
        <path d="M0 470 C110 380 190 415 280 330 C360 255 430 300 520 235 C600 180 690 250 780 300 C860 345 950 270 1040 315 C1130 360 1240 280 1330 320 C1380 342 1415 360 1440 370 L1440 620 L0 620 Z" />
      </g>
      <g class="mountain-layer layer-mid">
        <path d="M0 540 C100 470 180 490 270 420 C350 358 420 410 510 365 C600 320 670 390 760 420 C850 450 940 395 1030 430 C1120 465 1220 405 1320 445 C1380 468 1420 490 1440 498 L1440 620 L0 620 Z" />
      </g>
      <g class="mountain-layer layer-near">
        <path d="M0 600 C120 530 220 555 330 510 C440 465 520 520 630 505 C740 490 830 540 940 520 C1050 500 1160 545 1260 530 C1330 520 1390 545 1440 560 L1440 620 L0 620 Z" />
      </g>
    </svg>

    <div class="cloud-ribbon cloud-ribbon-a">
      <svg viewBox="0 0 800 100" fill="none">
        <path d="M10 74h170c34 0 46-12 46-28 0-15-14-25-30-21-9 2-14 9-11 17 3 8 13 11 22 8M300 68h190c28 0 42-10 42-24 0-12-11-20-23-17-7 2-11 8-8 14 3 6 10 8 17 6M570 78h150c30 0 42-11 42-25 0-12-12-21-25-18" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" />
        <path d="M60 86h300M420 88h320" stroke="currentColor" stroke-width="0.7" stroke-linecap="round" opacity="0.5" />
      </svg>
    </div>
    <div class="cloud-ribbon cloud-ribbon-b">
      <svg viewBox="0 0 800 100" fill="none">
        <path d="M20 60h170c30 0 44-12 44-26 0-13-12-22-26-18-8 2-12 8-9 15 3 7 11 9 19 7M310 72h180c26 0 38-10 38-22 0-11-10-19-21-16-7 2-10 7-7 13 2 5 9 7 15 5M580 64h150c28 0 40-10 40-23 0-11-11-20-24-17" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" />
      </svg>
    </div>

    <!-- 暗色：保留玄穹星云、星盘与星点 -->
    <div class="nebula nebula-violet"></div>
    <div class="nebula nebula-teal"></div>
    <div class="nebula nebula-amber"></div>

    <div class="astrolabe-backdrop">
      <div class="astro-ring astro-ring-a"></div>
      <div class="astro-ring astro-ring-b"></div>
      <div class="astro-ring astro-ring-c"></div>
    </div>

    <canvas ref="canvasRef" class="star-canvas"></canvas>

    <div class="mist-band mist-band-a"></div>
    <div class="mist-band mist-band-b"></div>
    <div class="grain-veil"></div>
  </div>
</template>

<script setup lang="ts">
const rootRef = ref<HTMLDivElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)

interface Particle {
  x: number
  y: number
  r: number
  baseAlpha: number
  phase: number
  speed: number
  driftX: number
  driftY: number
  color: string
}

interface StarLink {
  a: Particle
  b: Particle
  alpha: number
}

interface Meteor {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
}

let raf = 0
let pointerRaf = 0
let pendingPointer: PointerEvent | null = null
let resizeHandler: (() => void) | null = null
let pointerHandler: ((event: PointerEvent) => void) | null = null
let themeObserver: MutationObserver | null = null
let darkMode = false

onMounted(() => {
  const canvas = canvasRef.value
  const root = rootRef.value
  if (!canvas || !root) return
  const rawCtx = canvas.getContext('2d')
  if (!rawCtx) return
  const ctx: CanvasRenderingContext2D = rawCtx
  const cv: HTMLCanvasElement = canvas

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const darkPalette = ['#fff6df', '#ffe6ae', '#d8b36b', '#8fe0cf', '#f08a6d', '#cfe4ff']
  const lightPalette = ['#b28a48', '#8b6a36', '#c49a58', '#5f8475', '#b14632']
  let width = 0
  let height = 0
  let dpr = 1
  let stars: Particle[] = []
  let links: StarLink[] = []
  let meteors: Meteor[] = []
  let nextMeteorAt = performance.now() + 4200

  darkMode = document.documentElement.dataset.theme === 'dark'

  function makeStars() {
    if (darkMode) {
      const count = Math.max(64, Math.min(190, Math.round((width * height) / 10500)))
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() < 0.86 ? Math.random() * 1.25 + 0.35 : Math.random() * 2.2 + 1.2,
        baseAlpha: Math.random() * 0.55 + 0.25,
        phase: Math.random() * Math.PI * 2,
        speed: Math.random() * 0.0014 + 0.0005,
        driftX: Math.random() * 0.016 + 0.004,
        driftY: (Math.random() - 0.5) * 0.012,
        color: darkPalette[Math.floor(Math.random() * darkPalette.length)] ?? '#fff6df',
      }))
      return
    }
    // 浅色：少量缓慢上浮的金色微尘，保持纸面安静
    const count = Math.max(18, Math.min(42, Math.round((width * height) / 42000)))
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 1.5 + 0.7,
      baseAlpha: Math.random() * 0.22 + 0.12,
      phase: Math.random() * Math.PI * 2,
      speed: Math.random() * 0.0007 + 0.0003,
      driftX: (Math.random() - 0.5) * 0.008,
      driftY: -(Math.random() * 0.014 + 0.004),
      color: lightPalette[Math.floor(Math.random() * lightPalette.length)] ?? '#b28a48',
    }))
  }

  function buildLinks() {
    links = []
    for (let i = 0; i < stars.length; i += 1) {
      const a = stars[i]!
      for (let j = i + 1; j < stars.length; j += 1) {
        const b = stars[j]!
        const dx = a.x - b.x
        const dy = a.y - b.y
        const distSq = dx * dx + dy * dy
        if (distSq > 115 * 115) continue
        const alpha = (1 - Math.sqrt(distSq) / 115) * 0.07
        links.push({ a, b, alpha })
      }
    }
  }

  function resize() {
    width = window.innerWidth
    height = window.innerHeight
    dpr = Math.min(window.devicePixelRatio || 1, 2)
    cv.width = Math.round(width * dpr)
    cv.height = Math.round(height * dpr)
    cv.style.width = `${width}px`
    cv.style.height = `${height}px`
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    makeStars()
    buildLinks()
    if (reduceMotion) draw(performance.now())
  }

  function spawnMeteor(now: number) {
    const startX = width * (0.25 + Math.random() * 0.7)
    const startY = height * (0.04 + Math.random() * 0.28)
    const speed = 0.42 + Math.random() * 0.32
    const angle = Math.PI * (0.72 + Math.random() * 0.1)
    meteors.push({
      x: startX,
      y: startY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed * -1,
      life: 0,
      maxLife: 900 + Math.random() * 420,
    })
    nextMeteorAt = now + 6200 + Math.random() * 5200
  }

  function draw(now: number) {
    ctx.clearRect(0, 0, width, height)

    if (darkMode && !reduceMotion && links.length) {
      ctx.lineWidth = 0.6
      for (const link of links) {
        ctx.strokeStyle = `rgba(216, 179, 107, ${link.alpha.toFixed(3)})`
        ctx.beginPath()
        ctx.moveTo(link.a.x, link.a.y)
        ctx.lineTo(link.b.x, link.b.y)
        ctx.stroke()
      }
    }

    for (const star of stars) {
      if (!reduceMotion) {
        star.x += star.driftX
        star.y += star.driftY
        if (star.x > width + 6) star.x = -6
        if (star.x < -6) star.x = width + 6
        if (star.y < -6) star.y = height + 6
        if (star.y > height + 6) star.y = -6
      }
      const pulse = reduceMotion ? 1 : 0.55 + 0.45 * Math.sin(now * star.speed + star.phase)
      const alpha = Math.min(1, star.baseAlpha * pulse)
      ctx.globalAlpha = alpha
      ctx.fillStyle = star.color
      ctx.beginPath()
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2)
      ctx.fill()
      if (star.r > 1.7) {
        ctx.globalAlpha = alpha * 0.35
        ctx.beginPath()
        ctx.arc(star.x, star.y, star.r * 2.8, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    ctx.globalAlpha = 1

    if (darkMode && !reduceMotion) {
      if (now > nextMeteorAt) spawnMeteor(now)
      meteors = meteors.filter((meteor) => {
        meteor.life += 16
        meteor.x += meteor.vx * 16
        meteor.y += meteor.vy * 16
        const fade = Math.max(0, 1 - meteor.life / meteor.maxLife)
        const tailX = meteor.x - meteor.vx * 42
        const tailY = meteor.y - meteor.vy * 42
        const gradient = ctx.createLinearGradient(meteor.x, meteor.y, tailX, tailY)
        gradient.addColorStop(0, `rgba(255, 246, 223, ${0.85 * fade})`)
        gradient.addColorStop(0.4, `rgba(236, 194, 122, ${0.38 * fade})`)
        gradient.addColorStop(1, 'rgba(236, 194, 122, 0)')
        ctx.strokeStyle = gradient
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.moveTo(meteor.x, meteor.y)
        ctx.lineTo(tailX, tailY)
        ctx.stroke()
        return meteor.life < meteor.maxLife && meteor.x > -80 && meteor.y > -80
      })
    }
  }

  let lastFrameAt = 0
  function loop(now: number) {
    // 环境星空不需要 60fps，限到约 30fps 以降低低端设备与移动端耗电
    if (!lastFrameAt || now - lastFrameAt >= 32) {
      draw(now)
      lastFrameAt = now
    }
    raf = window.requestAnimationFrame(loop)
  }

  function applyPointer() {
    pointerRaf = 0
    if (!pendingPointer) return
    const event = pendingPointer
    pendingPointer = null
    if (event.pointerType === 'touch') return
    const el = rootRef.value
    if (!el) return
    el.style.setProperty('--mx', `${event.clientX}px`)
    el.style.setProperty('--my', `${event.clientY}px`)
    el.style.setProperty('--parallax-x', `${((event.clientX / Math.max(width, 1) - 0.5) * 26).toFixed(1)}px`)
    el.style.setProperty('--parallax-y', `${((event.clientY / Math.max(height, 1) - 0.5) * 18).toFixed(1)}px`)
  }

  pointerHandler = (event: PointerEvent) => {
    pendingPointer = event
    if (pointerRaf) return
    pointerRaf = window.requestAnimationFrame(applyPointer)
  }

  themeObserver = new MutationObserver(() => {
    const nextDark = document.documentElement.dataset.theme === 'dark'
    if (nextDark === darkMode) return
    darkMode = nextDark
    meteors = []
    nextMeteorAt = performance.now() + 4200
    makeStars()
    buildLinks()
    if (reduceMotion) draw(performance.now())
  })
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })

  resizeHandler = () => resize()
  window.addEventListener('resize', resizeHandler, { passive: true })
  window.addEventListener('pointermove', pointerHandler, { passive: true })
  resize()
  if (!reduceMotion) raf = window.requestAnimationFrame(loop)
})

onBeforeUnmount(() => {
  if (raf) window.cancelAnimationFrame(raf)
  if (pointerRaf) window.cancelAnimationFrame(pointerRaf)
  if (resizeHandler) window.removeEventListener('resize', resizeHandler)
  if (pointerHandler) window.removeEventListener('pointermove', pointerHandler)
  themeObserver?.disconnect()
  themeObserver = null
})
</script>