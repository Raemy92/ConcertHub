import { Concert } from '@/entities/concert'
import { Participation } from '@/entities/participation'

export interface PlanningStyle {
  /** Average whole days between joining and the concert, rounded. */
  averageDays: number
  /** The attended concert the viewer joined closest to its date. */
  mostSpontaneous: { concert: Concert; days: number }
}

const DAY_MS = 24 * 60 * 60 * 1000

const localDay = (d: Date): number =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()

/**
 * How far ahead the viewer commits: per attended concert, the number of local
 * calendar days between the viewer's `joinedAt` and the concert date (clamped
 * to ≥ 0). Concerts without a usable `joinedAt` or date are skipped. Ties for
 * the most spontaneous join resolve to the later concert. Returns null when no
 * concert has usable data.
 */
export const planningStyle = (
  attendedConcerts: Concert[],
  participations: Participation[],
  viewerUid: string
): PlanningStyle | null => {
  const joinedAtById = new Map<string, number>()
  for (const p of participations) {
    if (p.userId === viewerUid && p.concertId && p.joinedAt > 0) {
      joinedAtById.set(p.concertId, p.joinedAt)
    }
  }

  let sum = 0
  let n = 0
  let best: { concert: Concert; days: number } | null = null
  for (const concert of attendedConcerts) {
    const joinedAt = concert.id ? joinedAtById.get(concert.id) : undefined
    const date = new Date(concert.date)
    if (joinedAt === undefined || Number.isNaN(date.getTime())) continue

    const days = Math.max(
      0,
      Math.round((localDay(date) - localDay(new Date(joinedAt))) / DAY_MS)
    )
    sum += days
    n += 1
    if (
      !best ||
      days < best.days ||
      (days === best.days && concert.date > best.concert.date)
    ) {
      best = { concert, days }
    }
  }

  if (!best || n === 0) return null
  return { averageDays: Math.round(sum / n), mostSpontaneous: best }
}
