import { Concert } from '@/entities/concert'
import { Participation } from '@/entities/participation'

import { BandsSeen, bandsSeen } from './bands-seen'
import { ConcertOfTheYear, concertOfTheYear } from './concert-of-the-year'
import { genreRanking } from './genre-ranking'
import { GroupRank, groupRank } from './group-rank'
import { attendedInYear } from './helpers'
import { monthCounts } from './month-counts'
import { Persona, persona } from './persona'
import { PlanningStyle, planningStyle } from './planning-style'
import { previousYearDelta } from './previous-year-delta'
import { spending } from './spending'
import { ticketsForOthers } from './tickets-for-others'
import { TopGenre } from './top-genre'
import { VenueCount, venueRanking } from './top-venue'
import { upcomingInYear } from './upcoming-in-year'
import { computeYearStats, STATS_LOCALE, YearStats } from './year-stats'

export interface WrappedData extends YearStats {
  bands: BandsSeen
  /** Top three genres. */
  genreRanking: TopGenre[]
  distinctGenres: number
  /** Attended concerts per month, January first. */
  monthCounts: number[]
  /** All attended locations ranked by visits. */
  venues: VenueCount[]
  topVenue: VenueCount | null
  /** Sum of listed ticket prices in CHF. */
  spending: number
  ticketsForOthers: number
  planning: PlanningStyle | null
  groupRank: GroupRank | null
  concertOfTheYear: ConcertOfTheYear | null
  previousYearDelta: number | null
  /** Joined concerts of the year that are still ahead. */
  upcoming: Concert[]
  persona: Persona
}

/**
 * Everything the Wrapped story needs for (viewer, year): the regular yearly
 * statistics plus the Wrapped-only aggregates. Computed from the whole,
 * unfiltered collections, like `computeYearStats`.
 */
export const computeWrapped = (
  concerts: Concert[],
  participations: Participation[],
  viewerUid: string,
  year: number,
  locale: string = STATS_LOCALE
): WrappedData => {
  const stats = computeYearStats(
    concerts,
    participations,
    viewerUid,
    year,
    locale
  )
  const attended = attendedInYear(concerts, participations, viewerUid, year)
  const genres = genreRanking(attended)
  const venues = venueRanking(attended)
  const planning = planningStyle(attended, participations, viewerUid)
  const rank = groupRank(concerts, participations, viewerUid, year)
  const forOthers = ticketsForOthers(attended, participations, viewerUid)

  return {
    ...stats,
    bands: bandsSeen(attended),
    genreRanking: genres.slice(0, 3),
    distinctGenres: genres.length,
    monthCounts: monthCounts(attended),
    venues,
    topVenue: venues[0] ?? null,
    spending: spending(attended),
    ticketsForOthers: forOthers,
    planning,
    groupRank: rank,
    concertOfTheYear: concertOfTheYear(attended, participations),
    previousYearDelta: previousYearDelta(
      concerts,
      participations,
      viewerUid,
      year
    ),
    upcoming: upcomingInYear(concerts, participations, viewerUid, year),
    persona: persona({
      total: stats.total,
      rank: rank?.rank ?? null,
      drove: stats.carpool.drove,
      ticketsForOthers: forOthers,
      topVenueCount: venues[0]?.count ?? 0,
      distinctGenres: genres.length,
      averagePlanningDays: planning?.averageDays ?? null
    })
  }
}
