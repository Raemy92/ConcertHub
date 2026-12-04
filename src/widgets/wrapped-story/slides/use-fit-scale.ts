import { RefObject, useLayoutEffect, useState } from 'react'

/**
 * Scale factor (≤ 1) that fits a fixed `baseWidth × baseHeight` stage into the
 * element behind `ref`. Lets the hand-placed sticker composition shrink on
 * small phones instead of overflowing. Falls back to 1 without
 * ResizeObserver (tests, very old browsers).
 */
export const useFitScale = (
  ref: RefObject<HTMLElement | null>,
  baseWidth: number,
  baseHeight: number
): number => {
  const [scale, setScale] = useState(1)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const update = () => {
      const { width, height } = el.getBoundingClientRect()
      if (width === 0 || height === 0) return
      setScale(Math.min(1, width / baseWidth, height / baseHeight))
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref, baseWidth, baseHeight])

  return scale
}
