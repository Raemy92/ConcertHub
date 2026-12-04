import { Concert } from '@/entities/concert'
import { Participation } from '@/entities/participation'

import { isInPast, isInYear } from './helpers'

export interface RankedUser {
  uid: string
  displayName: string
  total: number
}

export interface GroupRank {
  /** Standard competition rank (1, 2, 2, 4) by attended concerts. */
  rank: number
  /** Number of users with at least one attended concert in the year. */
  of: number
  /** Users with a strictly higher total than the viewer, closest first. */
  ahead: RankedUser[]
}

/**
 * The viewer's rank among all users by number of attended concerts in the
 * year (same "attended" definition as the rest of year-stats). Returns null
 * when the viewer attended nothing in the year.
 */
export const groupRank = (
  concerts: Concert[],
  participations: Participation[],
  viewerUid: string,
  year: number
): GroupRank | null => {
  const countedIds = new Set(
    concerts.filter((c) => isInYear(c, year) && isInPast(c)).map((c) => c.id)
  )

  const users = new Map<string, { displayName: string; ids: Set<string> }>()
  for (const p of participations) {
    if (!p.concertId || !countedIds.has(p.concertId)) continue
    const entry = users.get(p.userId) ?? {
      displayName: '',
      ids: new Set<string>()
    }
    entry.ids.add(p.concertId)
    if (p.displayName) entry.displayName = p.displayName
    users.set(p.userId, entry)
  }

  const viewerTotal = users.get(viewerUid)?.ids.size ?? 0
  if (viewerTotal === 0) return null

  const ahead: RankedUser[] = []
  for (const [uid, { displayName, ids }] of Array.from(users.entries())) {
    if (ids.size > viewerTotal) {
      ahead.push({ uid, displayName, total: ids.size })
    }
  }
  ahead.sort((a, b) =>
    a.total !== b.total
      ? a.total - b.total
      : a.displayName.localeCompare(b.displayName)
  )

  return { rank: ahead.length + 1, of: users.size, ahead }
}
