/**
 * 玄穹观星台 · 交互增强
 *  - [data-tilt]：卡片随鼠标做轻微 3D 倾斜与金边光晕（触屏与减少动态偏好下关闭）
 *  - [data-reveal]：滚动进入视口时淡入上升（默认内容可见，JS 启用后才加动画状态）
 *  - 为典籍 / 知识库 / 文章 / 问事结果等主要卡片自动补上倾斜能力
 */
export default defineNuxtPlugin((nuxtApp) => {
  if (typeof window === 'undefined') return
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const coarsePointer = window.matchMedia('(hover: none)').matches
  let revealObserver: IntersectionObserver | null = null
  let revealQueued = false

  const AUTO_TILT_SELECTOR = [
    '.book-card',
    '.article-card',
    '.kb-card',
    '.gua-card',
    '.claim-card',
    '.report-fact-card',
    '.pillar-card',
    '.step-card',
    '.sign-card',
    '.kb-path-card',
    '.kb-quote-card',
    '.kb-side-card',
  ].join(',')

  function enhanceCards() {
    for (const el of Array.from(document.querySelectorAll<HTMLElement>(AUTO_TILT_SELECTOR))) {
      if (!el.hasAttribute('data-tilt')) el.setAttribute('data-tilt', '')
    }
  }

  function ensureObserver() {
    if (revealObserver) return revealObserver
    revealObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          entry.target.classList.add('is-revealed')
          revealObserver?.unobserve(entry.target)
        }
      },
      { rootMargin: '0px 0px -2% 0px', threshold: 0.02 },
    )
    return revealObserver
  }

  function scanReveals() {
    if (reduceMotion) return
    const nodes = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'))
    if (!nodes.length) return
    document.documentElement.classList.add('cosmic-reveal-ready')
    const observer = ensureObserver()
    for (const node of nodes) {
      if (node.classList.contains('is-revealed')) continue
      const rect = node.getBoundingClientRect()
      // 当前视口内、已经滚过（含锚点跳转跳过）的区块直接显示，避免留下隐藏区块
      if (rect.top < window.innerHeight * 0.94) {
        node.classList.add('is-revealed')
        observer.unobserve(node)
      } else {
        observer.observe(node)
      }
    }
  }

  function scheduleRevealScan() {
    if (revealQueued) return
    revealQueued = true
    requestAnimationFrame(() => {
      revealQueued = false
      scanReveals()
    })
  }

  let pendingMove: PointerEvent | null = null
  let tiltRaf = 0

  function applyTilt(event: PointerEvent) {
    if (reduceMotion || coarsePointer || event.pointerType === 'touch') return
    const target = (event.target as Element | null)?.closest?.('[data-tilt]') as HTMLElement | null
    if (!target) return
    const rect = target.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const nx = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width - 0.5) * 2))
    const ny = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height - 0.5) * 2))
    target.style.setProperty('--tilt-ry', `${(nx * 3.6).toFixed(2)}deg`)
    target.style.setProperty('--tilt-rx', `${(-ny * 3).toFixed(2)}deg`)
    target.classList.add('is-tilting')
  }

  function onPointerMove(event: PointerEvent) {
    if (reduceMotion || coarsePointer || event.pointerType === 'touch') return
    pendingMove = event
    if (tiltRaf) return
    tiltRaf = window.requestAnimationFrame(() => {
      tiltRaf = 0
      if (pendingMove) {
        const next = pendingMove
        pendingMove = null
        applyTilt(next)
      }
    })
  }

  function onPointerOut(event: PointerEvent) {
    const target = (event.target as Element | null)?.closest?.('[data-tilt]') as HTMLElement | null
    if (!target) return
    const related = event.relatedTarget as Node | null
    if (related && target.contains(related)) return
    pendingMove = null
    target.classList.remove('is-tilting')
    for (const name of ['--tilt-ry', '--tilt-rx']) target.style.removeProperty(name)
  }

  function refreshPage() {
    enhanceCards()
    scanReveals()
  }

  function bootstrap() {
    enhanceCards()
    requestAnimationFrame(scanReveals)
  }

  document.addEventListener('pointermove', onPointerMove, { passive: true })
  document.addEventListener('pointerout', onPointerOut, { passive: true })
  window.addEventListener('scroll', scheduleRevealScan, { passive: true })
  nuxtApp.hook('app:mounted', bootstrap)
  nuxtApp.hook('page:finish', () => {
    requestAnimationFrame(refreshPage)
  })
})
