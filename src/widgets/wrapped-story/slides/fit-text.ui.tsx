import { CSSProperties, ReactNode, useLayoutEffect, useRef } from 'react'

interface FitTextProps {
  children: ReactNode
  /**
   * `line`: never wraps (key figures like "2026", "14", "CHF 480").
   * `words`: may wrap between words, but never inside a word.
   */
  mode?: 'line' | 'words'
  /** Smallest font size in px the text may shrink to. */
  minSize?: number
  /** Font size in px used when the CSS size cannot be resolved (jsdom). */
  maxSizeFallback?: number
  className?: string
  style?: CSSProperties
}

const MAX_PASSES = 6

/**
 * Shrinks the font size until the text fits its own width — measured on the
 * real element, again whenever the element resizes or web fonts finish
 * loading (a late display font is much wider than its fallback). Writes the
 * size straight to the element to avoid re-render loops.
 */
export const FitText = ({
  children,
  mode = 'line',
  minSize = 18,
  maxSizeFallback = 48,
  className,
  style
}: FitTextProps) => {
  const ref = useRef<HTMLParagraphElement>(null)
  const baseSize = style?.fontSize

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return

    const fit = () => {
      // Back to the responsive maximum from the props (React set it inline;
      // clearing it would fall back to the inherited size).
      el.style.fontSize =
        typeof baseSize === 'number' ? `${baseSize}px` : (baseSize ?? '')
      const computed = parseFloat(getComputedStyle(el).fontSize)
      let size = Number.isFinite(computed) ? computed : maxSizeFallback
      for (let i = 0; i < MAX_PASSES; i += 1) {
        const available = el.clientWidth
        const needed = el.scrollWidth
        if (available <= 0 || needed <= available + 0.5 || size <= minSize) {
          break
        }
        size = Math.max(minSize, Math.floor((size * available) / needed))
        el.style.fontSize = `${size}px`
      }
    }

    fit()
    const observer =
      typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(fit)
    observer?.observe(el)
    const fonts = typeof document !== 'undefined' ? document.fonts : undefined
    fonts?.addEventListener?.('loadingdone', fit)
    void fonts?.ready?.then(fit)
    return () => {
      observer?.disconnect()
      fonts?.removeEventListener?.('loadingdone', fit)
    }
  }, [children, mode, minSize, maxSizeFallback, baseSize])

  return (
    <p
      ref={ref}
      className={className}
      style={{
        margin: 0,
        whiteSpace: mode === 'line' ? 'nowrap' : 'normal',
        overflowWrap: 'normal',
        wordBreak: 'normal',
        hyphens: 'manual',
        ...style
      }}
    >
      {children}
    </p>
  )
}
