import { GroupRank } from './group-rank'
import { PersonaId } from './persona'
import type { WrappedData } from './wrapped'

const LOCALE = 'de-CH'

/** "CHF 480" — whole francs, Swiss grouping. */
export const formatChf = (amount: number): string =>
  new Intl.NumberFormat(LOCALE, {
    style: 'currency',
    currency: 'CHF',
    maximumFractionDigits: 0,
    minimumFractionDigits: 0
  }).format(Math.round(amount))

/** "12. Oktober" for a concert date string; the raw string if unparsable. */
export const formatDayMonth = (date: string): string => {
  const d = new Date(date)
  if (Number.isNaN(d.getTime())) return date
  return new Intl.DateTimeFormat(LOCALE, {
    day: 'numeric',
    month: 'long'
  }).format(d)
}

/** Genre keys are stored lower-case ("post-punk") — "Post-Punk" for display. */
export const genreLabel = (genre: string): string =>
  genre
    .trim()
    .split(/([\s-]+)/)
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : part))
    .join('')

/** First name for friendly copy; falls back to "Jemand". */
export const firstName = (displayName: string | undefined | null): string =>
  displayName?.trim().split(/\s+/)[0] || 'Jemand'

/** "1 Konzert" / "3 Konzerte". */
export const plural = (n: number, one: string, many: string): string =>
  `${n} ${n === 1 ? one : many}`

/**
 * The rank line on the concerts slide. No collective nouns ("Crew") — the
 * group is addressed via names (design Decision 7a). Null when there is
 * nobody to compare with.
 */
export const rankLine = (rank: GroupRank | null): string | null => {
  if (!rank || rank.of < 2) return null
  if (rank.rank === 1) return 'Niemand war öfter dabei als du.'
  const closest = firstName(rank.ahead[0]?.displayName)
  if (rank.ahead.length === 1) return `Nur ${closest} war öfter unterwegs.`
  return `Knapp hinter ${closest}.`
}

/** "3 mehr als 2025" etc.; null without a previous-year comparison. */
export const deltaLine = (
  delta: number | null,
  year: number
): string | null => {
  if (delta === null) return null
  if (delta > 0) return `${delta} mehr als ${year - 1}`
  if (delta < 0) return `${-delta} weniger als ${year - 1}`
  return `Gleich viele wie ${year - 1}`
}

export const PERSONA_TAGLINES: Record<PersonaId, string> = {
  rookie: 'Der Anfang ist gemacht.',
  champion: 'Niemand war öfter an Konzerten.',
  driver: 'Ohne dich wären einige zu Fuss gegangen.',
  'ticket-hero': 'Hat die Tickets, bevor andere wach sind.',
  regular: 'Die Security kennt dich beim Namen.',
  'genre-nomad': 'Hauptsache laut. Genre egal.',
  spontaneous: 'Zusagen? Am liebsten gestern.',
  'early-planner': 'Der Kalender fürs nächste Jahr ist schon voll.',
  default: 'Immer dabei, wenn es laut wird.'
}

/** Everything printed on the Wrapped "Backstage-Pass" and its stickers. */
export interface WrappedPass {
  /** Barcode caption, e.g. "CH-WRAPPED-2026-0014" (last part = concerts). */
  code: string
  initials: string
  name: string
  role: string
  tagline: string
  /** Small chips on the pass ("31 Bands", "7 Locations"). */
  chips: string[]
  concerts: number
  genre: string | null
  venue: { name: string; count: number } | null
  spending: string | null
  buddy: string | null
}

const initialsOf = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '??'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

/**
 * Content of the summary pass, shared by the last slide and the share image.
 * Stickers without data are null and simply not rendered.
 */
export const wrappedPass = (
  data: WrappedData,
  year: number,
  displayName: string
): WrappedPass => {
  const chips: string[] = []
  if (data.bands.total > 0) {
    chips.push(plural(data.bands.total, 'Band', 'Bands'))
  }
  if (data.distinctLocations > 0) {
    chips.push(plural(data.distinctLocations, 'Location', 'Locations'))
  }
  return {
    code: `CH-WRAPPED-${year}-${String(data.total).padStart(4, '0')}`,
    initials: initialsOf(displayName),
    name: firstName(displayName),
    role: data.persona.label,
    tagline: PERSONA_TAGLINES[data.persona.id],
    chips,
    concerts: data.total,
    genre: data.topGenre ? genreLabel(data.topGenre.genre) : null,
    venue:
      data.topVenue && data.topVenue.count >= 2
        ? { name: data.topVenue.name, count: data.topVenue.count }
        : null,
    spending: data.spending > 0 ? formatChf(data.spending) : null,
    buddy: data.topBuddies[0] ? firstName(data.topBuddies[0].displayName) : null
  }
}
