import { Concert } from '@/entities/concert'

export interface VenueCount {
  name: string
  count: number
}

/**
 * Attended locations ranked by visit count, descending. Ties break by the
 * most recent visit. Locations are trimmed; empty ones are ignored.
 */
export const venueRanking = (attendedConcerts: Concert[]): VenueCount[] => {
  const venues = new Map<string, { count: number; latest: string }>()
  for (const concert of attendedConcerts) {
    const name = concert.location?.trim()
    if (!name) continue
    const existing = venues.get(name)
    if (existing) {
      existing.count += 1
      if (concert.date > existing.latest) existing.latest = concert.date
    } else {
      venues.set(name, { count: 1, latest: concert.date })
    }
  }

  return Array.from(venues.entries())
    .sort(([, a], [, b]) => {
      if (b.count !== a.count) return b.count - a.count
      return a.latest < b.latest ? 1 : a.latest > b.latest ? -1 : 0
    })
    .map(([name, { count }]) => ({ name, count }))
}

/** The most visited location ("Stammlokal"), or null without locations. */
export const topVenue = (attendedConcerts: Concert[]): VenueCount | null =>
  venueRanking(attendedConcerts)[0] ?? null
