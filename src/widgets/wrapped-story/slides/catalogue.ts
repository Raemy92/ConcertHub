import { WrappedData } from '@/shared/lib/year-stats'
import { genreGradient } from '@/shared/ui'

import { ConfettiBackdrop } from './confetti-backdrop.ui'
import {
  BandsSlide,
  GenreSlide,
  MonthSlide,
  VenuesSlide
} from './music-slides.ui'
import { ConcertsSlide, IntroSlide, RookieSlide } from './opening-slides.ui'
import {
  BuddiesSlide,
  CarpoolSlide,
  ConcertOfTheYearSlide
} from './people-slides.ui'
import { SummarySlide } from './summary-slide.ui'
import {
  PlanningSlide,
  SpendingSlide,
  UpcomingSlide
} from './time-money-slides.ui'
import { SlideDef, SlideId } from './types'

/** Slides with lists or chips get a bit more reading time. */
const LIST_SLIDE_DURATION_MS = 10_000

export const SLIDES: Record<SlideId, SlideDef> = {
  intro: {
    id: 'intro',
    label: 'Intro',
    isAvailable: () => true,
    Component: IntroSlide
  },
  concerts: {
    id: 'concerts',
    label: 'Konzerte',
    isAvailable: (d) => d.total >= 1,
    Component: ConcertsSlide
  },
  bands: {
    id: 'bands',
    label: 'Bands',
    durationMs: LIST_SLIDE_DURATION_MS,
    isAvailable: (d) => d.bands.total > 0,
    Component: BandsSlide
  },
  genre: {
    id: 'genre',
    label: 'Top-Genre',
    isAvailable: (d) => d.genreRanking.length > 0,
    Component: GenreSlide,
    background: (d) =>
      d.genreRanking[0]
        ? `linear-gradient(160deg, ${genreGradient(d.genreRanking[0].genre).a} 0%, ${genreGradient(d.genreRanking[0].genre).b} 60%, #0e1530 100%)`
        : undefined
  },
  month: {
    id: 'month',
    label: 'Top-Monat',
    isAvailable: (d) => d.total >= 2 && d.bestMonth !== null,
    Component: MonthSlide
  },
  venues: {
    id: 'venues',
    label: 'Locations',
    durationMs: LIST_SLIDE_DURATION_MS,
    isAvailable: (d) => d.topVenue !== null,
    Component: VenuesSlide
  },
  buddies: {
    id: 'buddies',
    label: 'Konzert-Buddies',
    durationMs: LIST_SLIDE_DURATION_MS,
    isAvailable: (d) => d.topBuddies.length > 0,
    Component: BuddiesSlide
  },
  carpool: {
    id: 'carpool',
    label: 'Fahrgemeinschaft',
    isAvailable: (d) => d.carpool.drove + d.carpool.rode > 0,
    Component: CarpoolSlide
  },
  spending: {
    id: 'spending',
    label: 'Ticketpreise',
    isAvailable: (d) => d.spending > 0 || d.ticketsForOthers > 0,
    Component: SpendingSlide
  },
  planning: {
    id: 'planning',
    label: 'Planung',
    isAvailable: (d) => d.total >= 2 && d.planning !== null,
    Component: PlanningSlide
  },
  'concert-of-the-year': {
    id: 'concert-of-the-year',
    label: 'Konzert des Jahres',
    isAvailable: (d) =>
      d.total >= 2 &&
      d.concertOfTheYear !== null &&
      d.concertOfTheYear.participantCount >= 2,
    Component: ConcertOfTheYearSlide
  },
  upcoming: {
    id: 'upcoming',
    label: 'Noch nicht vorbei',
    durationMs: LIST_SLIDE_DURATION_MS,
    isAvailable: (d) => d.upcoming.length > 0,
    Component: UpcomingSlide
  },
  rookie: {
    id: 'rookie',
    label: 'Ein Konzert',
    isAvailable: (d) => d.total === 1,
    Component: RookieSlide
  },
  summary: {
    id: 'summary',
    label: 'Zusammenfassung',
    Backdrop: ConfettiBackdrop,
    isAvailable: () => true,
    Component: SummarySlide
  }
}

const DEFAULT_ORDER: SlideId[] = [
  'intro',
  'concerts',
  'bands',
  'genre',
  'month',
  'venues',
  'buddies',
  'carpool',
  'spending',
  'planning',
  'concert-of-the-year',
  'upcoming',
  'summary'
]

/** Shortened, cheeky sequence for exactly one attended concert. */
const ROOKIE_ORDER: SlideId[] = [
  'intro',
  'rookie',
  'genre',
  'buddies',
  'upcoming',
  'summary'
]

/**
 * The slides to show for this viewer, in order. Slides without meaningful
 * data are skipped (design Decision 7).
 */
export const buildSequence = (data: WrappedData): SlideDef[] =>
  (data.total === 1 ? ROOKIE_ORDER : DEFAULT_ORDER)
    .map((id) => SLIDES[id])
    .filter((slide) => slide.isAvailable(data))
