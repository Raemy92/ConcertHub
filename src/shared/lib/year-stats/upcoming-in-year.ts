import { Concert } from '@/entities/concert'
import { Participation } from '@/entities/participation'

import { isAttended, isInPast, isInYear } from './helpers'

/**
 * Concerts in `year` the viewer has joined that are not yet in the past
 * (today or later), ascending by date — "Noch nicht vorbei".
 */
export const upcomingInYear = (
  concerts: Concert[],
  participations: Participation[],
  viewerUid: string,
  year: number
): Concert[] =>
  concerts
    .filter(
      (c) =>
        isInYear(c, year) &&
        !isInPast(c) &&
        isAttended(c, participations, viewerUid)
    )
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
