import { Concert } from '@/entities/concert'
import { Participation } from '@/entities/participation'

/**
 * Number of tickets the viewer bought for other participants of attended
 * concerts (`ticketPurchasedBy === viewer` on someone else's participation).
 */
export const ticketsForOthers = (
  attendedConcerts: Concert[],
  participations: Participation[],
  viewerUid: string
): number => {
  const attendedIds = new Set(attendedConcerts.map((c) => c.id))
  return participations.filter(
    (p) =>
      attendedIds.has(p.concertId) &&
      p.userId !== viewerUid &&
      p.ticketPurchasedBy === viewerUid
  ).length
}
