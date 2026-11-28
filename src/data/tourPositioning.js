/**
 * Detects whether two dashboard cards are arranged horizontally (side-by-side)
 * or vertically (stacked) from their bounding client rectangles.
 */
export function detectPairCardLayout(firstRect, secondRect) {
  if (!firstRect || !secondRect) return 'horizontal'
  const minHeight = Math.max(1, Math.min(firstRect.height || 0, secondRect.height || 0))
  const sameRow = Math.abs(firstRect.top - secondRect.top) < minHeight * 0.5
  const sideBySide = secondRect.left >= (firstRect.right - 24)
  return sameRow && sideBySide ? 'horizontal' : 'vertical'
}

function overlapArea(a, b) {
  const xOverlap = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left))
  const yOverlap = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top))
  return xOverlap * yOverlap
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val))
}

/**
 * Computes a viewport-safe fixed position { left, top, placement } for the
 * guided-tour card relative to the highlighted target rectangles.
 */
export function computeTourCardPosition({
  targetRects = [],
  cardSize = { width: 340, height: 200 },
  viewport = { width: 1280, height: 800 },
  headerBottom = 76,
}) {
  const margin = 12
  const gap = 14
  const cardW = Math.min(cardSize.width || 340, Math.max(220, viewport.width - margin * 2))
  const cardH = Math.min(cardSize.height || 200, Math.max(140, viewport.height - headerBottom - margin * 2))
  const minTop = Math.max(margin, headerBottom + 8)
  const maxTop = Math.max(minTop, viewport.height - cardH - margin)
  const maxLeft = Math.max(margin, viewport.width - cardW - margin)

  const validRects = (Array.isArray(targetRects) ? targetRects : []).filter(
    (r) => r && Number.isFinite(r.left) && Number.isFinite(r.top) && r.width > 0 && r.height > 0,
  )

  if (validRects.length === 0) {
    return {
      left: margin,
      top: maxTop,
      placement: 'bottom-fallback',
    }
  }

  const union = validRects.reduce(
    (acc, r) => ({
      left: Math.min(acc.left, r.left),
      top: Math.min(acc.top, r.top),
      right: Math.max(acc.right, r.right),
      bottom: Math.max(acc.bottom, r.bottom),
    }),
    { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity },
  )

  const centeredLeft = clamp(union.left + (union.right - union.left - cardW) / 2, margin, maxLeft)
  const centeredTop = clamp(union.top + (union.bottom - union.top - cardH) / 2, minTop, maxTop)

  const candidates = [
    // Below target
    {
      placement: 'bottom',
      left: centeredLeft,
      top: union.bottom + gap,
    },
    // Above target
    {
      placement: 'top',
      left: centeredLeft,
      top: union.top - cardH - gap,
    },
    // Left of target (ideal for right-side drawer / profile menu)
    {
      placement: 'left',
      left: union.left - cardW - gap,
      top: centeredTop,
    },
    // Right of target
    {
      placement: 'right',
      left: union.right + gap,
      top: centeredTop,
    },
    // Safe corner fallbacks
    {
      placement: 'bottom-corner',
      left: margin,
      top: maxTop,
    },
    {
      placement: 'top-corner',
      left: margin,
      top: minTop,
    },
  ]

  let best = null
  for (const cand of candidates) {
    const clampedLeft = clamp(cand.left, margin, maxLeft)
    const clampedTop = clamp(cand.top, minTop, maxTop)
    const box = {
      left: clampedLeft,
      top: clampedTop,
      right: clampedLeft + cardW,
      bottom: clampedTop + cardH,
    }
    const totalOverlap = validRects.reduce((sum, r) => sum + overlapArea(box, r), 0)
    const outOfBoundsPenalty =
      Math.abs(cand.left - clampedLeft) + Math.abs(cand.top - clampedTop)
    const score = totalOverlap * 10 + outOfBoundsPenalty
    if (!best || score < best.score) {
      best = {
        left: Math.round(clampedLeft),
        top: Math.round(clampedTop),
        placement: cand.placement,
        score,
      }
    }
  }

  return {
    left: best.left,
    top: best.top,
    placement: best.placement,
  }
}
