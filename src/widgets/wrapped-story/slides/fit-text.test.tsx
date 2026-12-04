import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { FitText } from './fit-text.ui'

/**
 * jsdom has no layout: fake it. Every element is 300 px wide; the text needs
 * `chars × fontSize × 0.8` px (a wide display font).
 */
const AVAILABLE = 300
const originals = {
  client: Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth'),
  scroll: Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollWidth')
}

const fontSizeOf = (el: HTMLElement, fallback: number) => {
  const px = parseFloat(el.style.fontSize)
  return Number.isFinite(px) ? px : fallback
}

beforeEach(() => {
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
    configurable: true,
    get: () => AVAILABLE
  })
  Object.defineProperty(HTMLElement.prototype, 'scrollWidth', {
    configurable: true,
    get(this: HTMLElement) {
      const size = fontSizeOf(
        this,
        Number(this.parentElement?.dataset.fallback ?? 0)
      )
      const needed = (this.textContent ?? '').length * size * 0.8
      return Math.max(AVAILABLE, Math.ceil(needed))
    }
  })
})

afterEach(() => {
  if (originals.client) {
    Object.defineProperty(
      HTMLElement.prototype,
      'clientWidth',
      originals.client
    )
  }
  if (originals.scroll) {
    Object.defineProperty(
      HTMLElement.prototype,
      'scrollWidth',
      originals.scroll
    )
  }
})

const renderFit = (text: string, maxSize: number, minSize: number) => {
  render(
    <div data-fallback={maxSize}>
      <FitText
        maxSizeFallback={maxSize}
        minSize={minSize}
        // jsdom drops clamp(); a px value stands in for the CSS maximum
        style={{ fontSize: `${maxSize}px` }}
      >
        {text}
      </FitText>
    </div>
  )
  const el = screen.getByText(text)
  return el
}

describe('FitText', () => {
  it('keeps key figures on one line', () => {
    const el = renderFit('2026', 120, 40)
    expect(el.style.whiteSpace).toBe('nowrap')
    expect(el.style.overflowWrap).toBe('normal')
  })

  it('shrinks "2026" until it fits instead of wrapping the last digit', () => {
    // 4 × 120 × 0.8 = 384 px > 300 px available
    const el = renderFit('2026', 120, 40)
    const size = parseFloat(el.style.fontSize)
    expect(size).toBeLessThan(120)
    expect(4 * size * 0.8).toBeLessThanOrEqual(AVAILABLE)
  })

  it('leaves text that already fits at its maximum size', () => {
    // 2 × 120 × 0.8 = 192 px
    const el = renderFit('14', 120, 40)
    expect(el.style.fontSize).toBe('120px')
  })

  it('never goes below the minimum size', () => {
    const el = renderFit('CHF 1’234’567’890', 48, 22)
    expect(parseFloat(el.style.fontSize)).toBe(22)
  })

  it('lets text wrap between words in "words" mode', () => {
    render(
      <FitText mode="words" maxSizeFallback={36}>
        Deine Konzert-Buddies
      </FitText>
    )
    const el = screen.getByText('Deine Konzert-Buddies')
    expect(el.style.whiteSpace).toBe('normal')
    expect(el.style.overflowWrap).toBe('normal')
  })
})

describe('FitText – re-fitting', () => {
  it('restores the base size before re-measuring (no shrink to inherited size)', () => {
    const { rerender } = render(
      <div data-fallback={120}>
        <FitText maxSizeFallback={120} minSize={40} style={{ fontSize: 120 }}>
          14
        </FitText>
      </div>
    )
    rerender(
      <div data-fallback={120}>
        <FitText maxSizeFallback={120} minSize={40} style={{ fontSize: 120 }}>
          15
        </FitText>
      </div>
    )
    expect(screen.getByText('15').style.fontSize).toBe('120px')
  })
})
