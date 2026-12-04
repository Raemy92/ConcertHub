import type { ComponentType } from 'react'

import type { PassPalette } from '@/features/wrapped-share'
import type { WrappedData } from '@/shared/lib/year-stats'

import type { SlideStyle } from '../themes/types'

export type SlideId =
  | 'intro'
  | 'concerts'
  | 'bands'
  | 'genre'
  | 'month'
  | 'venues'
  | 'buddies'
  | 'carpool'
  | 'spending'
  | 'planning'
  | 'concert-of-the-year'
  | 'upcoming'
  | 'rookie'
  | 'summary'

export type ShareState = 'idle' | 'busy' | 'done' | 'error'

export interface SummaryActions {
  onShare: () => void
  shareState: ShareState
  /** Short feedback after sharing ("Bild gespeichert" …). */
  shareMessage?: string
  onRestart: () => void
  onOpenStats: () => void
}

export interface SlideProps {
  data: WrappedData
  year: number
  viewerName: string
  style: SlideStyle
  /** Theme colours of the summary pass (used by the last slide). */
  pass: PassPalette
  actions: SummaryActions
}

export interface SlideDef {
  id: SlideId
  /** Short accessible name of the slide ("Konzerte", "Top-Genre" …). */
  label: string
  isAvailable: (data: WrappedData) => boolean
  Component: ComponentType<SlideProps>
  /** Longer display time for content-heavy slides (lists); default 8 s. */
  durationMs?: number
  /** Decorative full-screen layer behind the slide content. */
  Backdrop?: ComponentType<Pick<SlideProps, 'pass'>>
  /** Data-driven background replacing the theme's (e.g. genre gradient). */
  background?: (data: WrappedData) => string | undefined
}
