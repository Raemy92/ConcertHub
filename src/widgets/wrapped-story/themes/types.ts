import type { ComponentType } from 'react'

import type { PassPalette } from '@/features/wrapped-share'

import type { SlideId, SlideProps } from '../slides/types'

export interface SlideStyle {
  background: string
  foreground: string
  /** Highlight colour for big numbers / kickers. */
  accent: string
  /** Secondary text colour (must keep ≥ 4.5:1 on `background`). */
  muted: string
  /** Fill for chips, rows and boxes. */
  surface: string
}

/**
 * The look of one Wrapped year. Release dates are NOT part of the theme —
 * they live in `shared/lib/year-stats/wrapped-availability.ts`.
 */
export interface WrappedTheme {
  id: string
  /** Optional stylesheet URL for the theme fonts (loaded on demand). */
  fontHref?: string
  fonts: { display: string; body: string }
  /** Style for slides without an entry in `slides`. */
  base: SlideStyle
  slides: Partial<Record<SlideId, SlideStyle>>
  /** Colours of the summary pass + stickers (slide and share image). */
  pass: PassPalette
  /** Replace a default slide component for this year only. */
  overrides?: Partial<Record<SlideId, ComponentType<SlideProps>>>
}
