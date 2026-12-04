import { Concert } from '@/entities/concert'

import { TopGenre } from './top-genre'

/**
 * All genres of attended concerts ranked by count, descending; ties break
 * alphabetically ascending (same ordering as `topGenre`). A concert with
 * multiple genres contributes one to each.
 */
export const genreRanking = (attendedConcerts: Concert[]): TopGenre[] => {
  const counts = new Map<string, number>()
  for (const concert of attendedConcerts) {
    for (const genre of concert.genres ?? []) {
      counts.set(genre, (counts.get(genre) ?? 0) + 1)
    }
  }
  return Array.from(counts.entries())
    .sort((a, b) => (b[1] !== a[1] ? b[1] - a[1] : a[0].localeCompare(b[0])))
    .map(([genre, count]) => ({ genre, count }))
}
