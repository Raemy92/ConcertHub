import { theme2026 } from './theme-2026'
import { fallbackTheme } from './theme-fallback'
import { WrappedTheme } from './types'

/**
 * One theme per Wrapped year. A year keeps its theme forever, so past years
 * are always shown in the design they shipped with. Next year: add
 * `theme-2027.ts`, register it here, and add its release date to
 * `WRAPPED_RELEASE_DATES` in `shared/lib/year-stats/wrapped-availability.ts`.
 */
const THEMES: Record<number, WrappedTheme> = {
  2026: theme2026
}

export const themeForYear = (year: number): WrappedTheme =>
  THEMES[year] ?? fallbackTheme

export type { SlideStyle, WrappedTheme } from './types'
