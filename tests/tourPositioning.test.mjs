import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { computeTourCardPosition, detectPairCardLayout } from '../src/data/tourPositioning.js'

describe('guided tour responsive positioning', () => {
  it('detects horizontal layout on desktop and vertical layout on mobile', () => {
    const desktopAqi = { top: 180, left: 40, right: 560, bottom: 480, width: 520, height: 300 }
    const desktopForecast = { top: 180, left: 580, right: 1140, bottom: 480, width: 560, height: 300 }
    assert.equal(detectPairCardLayout(desktopAqi, desktopForecast), 'horizontal')

    const mobileAqi = { top: 140, left: 16, right: 359, bottom: 420, width: 343, height: 280 }
    const mobileForecast = { top: 436, left: 16, right: 359, bottom: 720, width: 343, height: 284 }
    assert.equal(detectPairCardLayout(mobileAqi, mobileForecast), 'vertical')
  })

  it('places tooltip without overlapping target or exceeding viewport on desktop, tablet, and mobile', () => {
    // Desktop right-side assistant drawer -> tooltip should go to the left
    const desktopPos = computeTourCardPosition({
      targetRects: [{ left: 900, top: 80, right: 1260, bottom: 760, width: 360, height: 680 }],
      cardSize: { width: 340, height: 200 },
      viewport: { width: 1280, height: 800 },
      headerBottom: 72,
    })
    assert.equal(desktopPos.placement, 'left')
    assert.ok(desktopPos.left + 340 <= 900)

    // Mobile stacked card near top -> tooltip should go below without covering card
    const mobilePortrait = computeTourCardPosition({
      targetRects: [{ left: 16, top: 100, right: 359, bottom: 320, width: 343, height: 220 }],
      cardSize: { width: 330, height: 190 },
      viewport: { width: 375, height: 812 },
      headerBottom: 70,
    })
    assert.equal(mobilePortrait.placement, 'bottom')
    assert.ok(mobilePortrait.top >= 320)
    assert.ok(mobilePortrait.left >= 12 && mobilePortrait.left + 330 <= 375 - 12)

    // Mobile landscape -> stays strictly within viewport bounds
    const mobileLandscape = computeTourCardPosition({
      targetRects: [{ left: 16, top: 200, right: 650, bottom: 350, width: 634, height: 150 }],
      cardSize: { width: 320, height: 160 },
      viewport: { width: 667, height: 375 },
      headerBottom: 64,
    })
    assert.ok(mobileLandscape.top >= 72 && mobileLandscape.top + 160 <= 375 - 12)
    assert.ok(mobileLandscape.left >= 12 && mobileLandscape.left + 320 <= 667 - 12)
  })
})
