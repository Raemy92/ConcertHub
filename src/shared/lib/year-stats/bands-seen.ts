import { Concert } from '@/entities/concert'

export interface BandsSeen {
  /** Distinct bands seen live (headliners + opening bands). */
  total: number
  /** Distinct bands that headlined at least one attended concert. */
  headliners: number
  /** Distinct bands that only ever played as an opening band. */
  openers: number
  /** Distinct band names in order of first appearance (by concert date). */
  names: string[]
}

/**
 * Every band the viewer saw live across attended concerts. Names are trimmed
 * and de-duplicated case-insensitively; the first spelling wins. A band that
 * headlined at least once counts as headliner even if it also opened.
 */
export const bandsSeen = (attendedConcerts: Concert[]): BandsSeen => {
  const sorted = [...attendedConcerts].sort((a, b) =>
    a.date < b.date ? -1 : a.date > b.date ? 1 : 0
  )

  const bands = new Map<string, { name: string; headlined: boolean }>()
  const add = (raw: string | undefined, headlined: boolean) => {
    const name = raw?.trim()
    if (!name) return
    const key = name.toLowerCase()
    const existing = bands.get(key)
    if (existing) {
      existing.headlined ||= headlined
    } else {
      bands.set(key, { name, headlined })
    }
  }

  for (const concert of sorted) {
    add(concert.band, true)
    for (const opener of concert.openingBands ?? []) add(opener, false)
  }

  const all = Array.from(bands.values())
  const headliners = all.filter((b) => b.headlined).length
  return {
    total: all.length,
    headliners,
    openers: all.length - headliners,
    names: all.map((b) => b.name)
  }
}
