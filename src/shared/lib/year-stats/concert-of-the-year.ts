import { Concert } from '@/entities/concert'
import { Participation } from '@/entities/participation'

export interface ConcertOfTheYear {
  concert: Concert
  participantCount: number
  participants: { uid: string; displayName: string }[]
}

/**
 * The viewer's attended concert with the most participants (all users,
 * viewer included). Ties resolve to the later concert. Null on empty input.
 */
export const concertOfTheYear = (
  attendedConcerts: Concert[],
  participations: Participation[]
): ConcertOfTheYear | null => {
  let best: ConcertOfTheYear | null = null
  for (const concert of attendedConcerts) {
    const seen = new Set<string>()
    const participants: { uid: string; displayName: string }[] = []
    for (const p of participations) {
      if (p.concertId !== concert.id || seen.has(p.userId)) continue
      seen.add(p.userId)
      participants.push({ uid: p.userId, displayName: p.displayName ?? '' })
    }
    const count = participants.length
    if (
      !best ||
      count > best.participantCount ||
      (count === best.participantCount && concert.date > best.concert.date)
    ) {
      best = { concert, participantCount: count, participants }
    }
  }
  return best
}
