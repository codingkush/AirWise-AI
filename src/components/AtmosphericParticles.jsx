import { useEffect, useRef } from 'react'

const DARK_PALETTE = [
  '141, 201, 170', // soft teal
  '138, 174, 232', // calm blue
  '169, 154, 239', // muted lavender
]

const LIGHT_PALETTE = [
  '62, 134, 114',  // muted sage
  '44, 126, 118',  // pale teal
  '72, 128, 174',  // soft blue
]

const DARK_LEAF_RGB = '126, 184, 158' // muted sage-teal
const LIGHT_LEAF_RGB = '58, 128, 108' // calm botanical sage

function createParticle(width, height, index) {
  const seed = Math.sin(index * 12.9898 + 78.233) * 43758.5453
  const frac = seed - Math.floor(seed)
  // Bias some particles toward the upper header band so they remain visible above the cards
  const inHeaderBand = index % 5 < 2
  const y = inHeaderBand ? Math.random() * height * 0.28 : Math.random() * height
  return {
    x: Math.random() * width,
    y,
    radius: 1.4 + frac * 2.1,
    vx: (Math.random() - 0.5) * 0.22,
    vy: -0.05 - Math.random() * 0.15,
    alphaBase: 0.42 + Math.random() * 0.58,
    phase: Math.random() * Math.PI * 2,
    colorIndex: index % 3,
    depth: 0.4 + frac * 0.6,
  }
}

function createLeaf(width, height, index) {
  const xAnchors = [0.32, 0.64, 0.88]
  const yAnchors = [0.11, 0.14, 0.18]
  return {
    x: width * (xAnchors[index % xAnchors.length]),
    y: height * (yAnchors[index % yAnchors.length]),
    size: 20 + (index % 3) * 4,
    vx: 0.13 + (index % 2) * 0.04,
    vy: 0.02 + (index % 3) * 0.01,
    angle: index === 0 ? -0.45 : index === 1 ? 0.55 : -0.22,
    rotSpeed: index % 2 === 0 ? 0.0014 : -0.0012,
    swayPhase: index * 2.1,
  }
}

function drawLeafSilhouette(ctx, leaf, rgb, alpha) {
  ctx.save()
  ctx.translate(leaf.x, leaf.y)
  ctx.rotate(leaf.angle)
  const s = leaf.size
  // Slender, organic botanical leaf silhouette
  ctx.beginPath()
  ctx.moveTo(0, -s * 0.62)
  ctx.bezierCurveTo(s * 0.34, -s * 0.28, s * 0.3, s * 0.24, 0, s * 0.52)
  ctx.bezierCurveTo(-s * 0.28, s * 0.22, -s * 0.32, -s * 0.28, 0, -s * 0.62)
  ctx.closePath()
  ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`
  ctx.fill()

  // Delicate central midrib + short petiole
  ctx.beginPath()
  ctx.moveTo(0, -s * 0.48)
  ctx.lineTo(0, s * 0.66)
  ctx.strokeStyle = `rgba(${rgb}, ${(alpha * 1.45).toFixed(3)})`
  ctx.lineWidth = 0.85
  ctx.stroke()
  ctx.restore()
}

/**
 * Lightweight, zero-dependency atmospheric particle canvas for the AQI hero region.
 * Respects prefers-reduced-motion, pauses when hidden, and cleans up all listeners.
 */
export default function AtmosphericParticles() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const host = canvas?.parentElement
    if (!canvas || !host || typeof window === 'undefined') return undefined

    let ctx = null
    try {
      ctx = canvas.getContext('2d', { alpha: true })
    } catch {
      return undefined
    }
    if (!ctx) return undefined

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    let reducedMotion = motionQuery.matches
    let isDark = document.documentElement.dataset.theme === 'dark'
    let rafId = 0
    let width = 0
    let height = 0
    let dpr = 1
    let particles = []
    let leaves = []
    const pointer = { x: 0, y: 0, active: false }

    const syncSize = () => {
      const rect = host.getBoundingClientRect()
      width = Math.max(1, Math.floor(rect.width))
      height = Math.max(1, Math.floor(rect.height))
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const targetCount = width <= 600 ? 18 : 38
      if (particles.length !== targetCount) {
        particles = Array.from({ length: targetCount }, (_, i) => createParticle(width, height, i))
      }
      const targetLeaves = width <= 600 ? 0 : 3
      if (leaves.length !== targetLeaves) {
        leaves = Array.from({ length: targetLeaves }, (_, i) => createLeaf(width, height, i))
      }
    }

    const clearCanvas = () => {
      ctx.clearRect(0, 0, width, height)
    }

    const drawFrame = (now) => {
      if (reducedMotion || document.hidden) {
        rafId = 0
        return
      }

      clearCanvas()
      const palette = isDark ? DARK_PALETTE : LIGHT_PALETTE
      const maxAlpha = isDark ? 0.36 : 0.38

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i]
        p.x += p.vx
        p.y += p.vy

        if (p.y < -12) p.y = height + 12
        if (p.x < -12) p.x = width + 12
        if (p.x > width + 12) p.x = -12

        const twinkle = 0.72 + 0.28 * Math.sin(now * 0.0011 + p.phase)
        const alpha = p.alphaBase * maxAlpha * twinkle
        const offsetX = pointer.active ? pointer.x * 10 * p.depth : 0
        const offsetY = pointer.active ? pointer.y * 8 * p.depth : 0
        const px = p.x + offsetX
        const py = p.y + offsetY
        const rgb = palette[p.colorIndex]
        const drawRadius = isDark ? p.radius * 0.92 : p.radius * 1.12

        // Soft outer halo tuned per theme for atmospheric depth without glare
        ctx.beginPath()
        ctx.arc(px, py, drawRadius * (isDark ? 3.1 : 2.5), 0, Math.PI * 2)
        ctx.fillStyle = `rgba(${rgb}, ${(alpha * (isDark ? 0.22 : 0.24)).toFixed(3)})`
        ctx.fill()

        ctx.beginPath()
        ctx.arc(px, py, drawRadius, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`
        ctx.fill()
      }

      // 3 ultra-subtle botanical leaf silhouettes drifting on a gentle breeze (desktop only)
      const leafRgb = isDark ? DARK_LEAF_RGB : LIGHT_LEAF_RGB
      const leafAlpha = isDark ? 0.095 : 0.16
      for (let i = 0; i < leaves.length; i += 1) {
        const leaf = leaves[i]
        leaf.x += leaf.vx
        leaf.y += leaf.vy + Math.sin(now * 0.0007 + leaf.swayPhase) * 0.06
        leaf.angle += leaf.rotSpeed
        if (leaf.x > width + 30) leaf.x = -30
        if (leaf.y > height + 30) leaf.y = -30
        drawLeafSilhouette(ctx, leaf, leafRgb, leafAlpha)
      }

      rafId = window.requestAnimationFrame(drawFrame)
    }

    const startLoop = () => {
      if (rafId || reducedMotion || document.hidden) return
      rafId = window.requestAnimationFrame(drawFrame)
    }

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId)
        rafId = 0
      }
    }

    const handleMotionChange = (event) => {
      reducedMotion = event.matches
      if (reducedMotion) {
        stopLoop()
        clearCanvas()
      } else {
        syncSize()
        startLoop()
      }
    }

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopLoop()
      } else {
        startLoop()
      }
    }

    const handlePointerMove = (event) => {
      if (width <= 600 || reducedMotion) return
      const rect = host.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      pointer.x = ((event.clientX - rect.left) / rect.width - 0.5) * 2
      pointer.y = ((event.clientY - rect.top) / rect.height - 0.5) * 2
      pointer.active = true
    }

    const handlePointerLeave = () => {
      pointer.active = false
      pointer.x = 0
      pointer.y = 0
    }

    const themeObserver = new MutationObserver(() => {
      isDark = document.documentElement.dataset.theme === 'dark'
    })
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    })

    const resizeObserver = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => syncSize())
      : null
    if (resizeObserver) {
      resizeObserver.observe(host)
    } else {
      window.addEventListener('resize', syncSize)
    }

    motionQuery.addEventListener('change', handleMotionChange)
    document.addEventListener('visibilitychange', handleVisibilityChange)
    host.addEventListener('pointermove', handlePointerMove, { passive: true })
    host.addEventListener('pointerleave', handlePointerLeave)

    syncSize()
    if (!reducedMotion) {
      startLoop()
    } else {
      clearCanvas()
    }

    return () => {
      stopLoop()
      themeObserver.disconnect()
      if (resizeObserver) {
        resizeObserver.disconnect()
      } else {
        window.removeEventListener('resize', syncSize)
      }
      motionQuery.removeEventListener('change', handleMotionChange)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      host.removeEventListener('pointermove', handlePointerMove)
      host.removeEventListener('pointerleave', handlePointerLeave)
    }
  }, [])

  return <canvas ref={canvasRef} className="hero-particles-canvas" aria-hidden="true" />
}
