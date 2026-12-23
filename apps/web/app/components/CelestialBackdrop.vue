<template>
  <div ref="rootRef" class="celestial-backdrop" aria-hidden="true">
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
    <div class="cursor-aura"></div>
    <div class="grain-veil"></div>
  </div>
</template>

<script setup lang="ts">
const rootRef = ref<HTMLDivElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)

interface Star {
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

interface Meteor {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
}

let raf = 0
let resizeHandler: (() => void) | null = null
let pointerHandler: ((event: PointerEvent) => void) | null = null

onMounted(() => {
  const canvas = canvasRef.value
  const root = rootRef.value
  if (!canvas || !root) return
  const rawCtx = canvas.getContext('2d')
  if (!rawCtx) return
  const ctx: CanvasRenderingContext2D = rawCtx
  const cv: HTMLCanvasElement = canvas

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const palette = ['#fff6df', '#ffe6ae', '#cfe4ff', '#c8bdff', '#a9f3e2']
  let width = 0
  let height = 0
  let dpr = 1
  let stars: Star[] = []
  let meteors: Meteor[] = []
  let nextMeteorAt = performance.now() + 4200

  function makeStars() {
    const count = Math.max(46, Math.min(150, Math.round((width * height) / 13500)))
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() < 0.86 ? Math.random() * 1.25 + 0.35 : Math.random() * 2.2 + 1.2,
      baseAlpha: Math.random() * 0.55 + 0.25,
      phase: Math.random() * Math.PI * 2,
      speed: Math.random() * 0.0014 + 0.0005,
      driftX: Math.random() * 0.016 + 0.004,
      driftY: (Math.random() - 0.5) * 0.012,
      color: palette[Math.floor(Math.random() * palette.length)] ?? '#fff6df',
    }))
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

    // 星点之间的淡金连线，像一张缓慢呼吸的星图
    if (!reduceMotion) {
      ctx.lineWidth = 0.6
      for (let i = 0; i < stars.length; i += 1) {
        const a = stars[i]!
        for (let j = i + 1; j < stars.length; j += 1) {
          const b = stars[j]!
          const dx = a.x - b.x
          const dy = a.y - b.y
          const distSq = dx * dx + dy * dy
          if (distSq > 115 * 115) continue
          const dist = Math.sqrt(distSq)
          const alpha = (1 - dist / 115) * 0.07
          ctx.strokeStyle = `rgba(210, 195, 255, ${alpha.toFixed(3)})`
          ctx.beginPath()
          ctx.moveTo(a.x, a.y)
          ctx.lineTo(b.x, b.y)
          ctx.stroke()
        }
      }
    }

    for (const star of stars) {
      if (!reduceMotion) {
        star.x += star.driftX
        star.y += star.driftY
        if (star.x > width + 4) star.x = -4
        if (star.y < -4) star.y = height + 4
        if (star.y > height + 4) star.y = -4
      }
      const pulse = reduceMotion ? 1 : 0.58 + 0.42 * Math.sin(now * star.speed + star.phase)
      const alpha = Math.min(1, star.baseAlpha * pulse)
      ctx.globalAlpha = alpha
      ctx.fillStyle = star.color
      ctx.beginPath()
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2)
      ctx.fill()
      if (star.r > 1.6) {
        ctx.globalAlpha = alpha * 0.35
        ctx.beginPath()
        ctx.arc(star.x, star.y, star.r * 2.8, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    ctx.globalAlpha = 1

    if (!reduceMotion) {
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

  function loop(now: number) {
    draw(now)
    raf = window.requestAnimationFrame(loop)
  }

  pointerHandler = (event: PointerEvent) => {
    if (event.pointerType === 'touch') return
    root.style.setProperty('--mx', `${event.clientX}px`)
    root.style.setProperty('--my', `${event.clientY}px`)
  }

  resizeHandler = () => resize()
  window.addEventListener('resize', resizeHandler, { passive: true })
  window.addEventListener('pointermove', pointerHandler, { passive: true })
  resize()
  if (!reduceMotion) raf = window.requestAnimationFrame(loop)
})

onBeforeUnmount(() => {
  if (raf) window.cancelAnimationFrame(raf)
  if (resizeHandler) window.removeEventListener('resize', resizeHandler)
  if (pointerHandler) window.removeEventListener('pointermove', pointerHandler)
})
</script>