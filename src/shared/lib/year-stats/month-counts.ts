import { Concert } from '@/entities/concert'

/** Attended concerts per local calendar month, January first (12 entries). */
export const monthCounts = (attendedConcerts: Concert[]): number[] => {
  const counts = new Array<number>(12).fill(0)
  for (const concert of attendedConcerts) {
    const month = new Date(concert.date).getMonth()
    if (!Number.isNaN(month)) counts[month] += 1
  }
  return counts
}
