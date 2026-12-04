import { Concert } from '@/entities/concert'
import { Participation } from '@/entities/participation'

import { attendedInYear } from './helpers'

/**
 * Difference between the viewer's attended concerts in `year` and `year - 1`.
 * Null when the viewer attended nothing in the previous year (no meaningful
 * comparison, e.g. in the app's first year).
 */
export const previousYearDelta = (
  concerts: Concert[],
  participations: Participation[],
  viewerUid: string,
  year: number
): number | null => {
  const previous = attendedInYear(
    concerts,
    participations,
    viewerUid,
    year - 1
  ).length
  if (previous === 0) return null
  const current = attendedInYear(
    concerts,
    participations,
    viewerUid,
    year
  ).length
  return current - previous
}
