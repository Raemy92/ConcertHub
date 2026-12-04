export type PersonaId =
  | 'rookie'
  | 'champion'
  | 'driver'
  | 'ticket-hero'
  | 'regular'
  | 'genre-nomad'
  | 'spontaneous'
  | 'early-planner'
  | 'default'

export interface Persona {
  id: PersonaId
  label: string
}

export interface PersonaInput {
  total: number
  /** Rank among all users, null when unknown. */
  rank: number | null
  drove: number
  ticketsForOthers: number
  /** Visit count of the most visited location (0 when none). */
  topVenueCount: number
  distinctGenres: number
  /** Average days between joining and the concert, null when unknown. */
  averagePlanningDays: number | null
}

/** Tunable thresholds for the awarded title. */
export const PERSONA_THRESHOLDS = {
  championMinConcerts: 3,
  driverMinDrives: 3,
  /** Share of attended concerts the viewer drove to. */
  driverMinShare: 0.5,
  ticketHeroMinTickets: 5,
  regularMinVisits: 4,
  /** Share of attended concerts at the most visited location. */
  regularMinShare: 0.5,
  genreNomadMinGenres: 6,
  spontaneousMaxDays: 7,
  earlyPlannerMinDays: 60
} as const

export const PERSONA_LABELS: Record<PersonaId, string> = {
  rookie: 'Konzert-Rookie',
  champion: 'Konzert-Champion',
  driver: 'Fahrdienst-Legende',
  'ticket-hero': 'Ticket-Held',
  regular: 'Stammgast',
  'genre-nomad': 'Genre-Nomade',
  spontaneous: 'Spontan-Zusager',
  'early-planner': 'Frühplaner',
  default: 'Konzertgänger'
}

const T = PERSONA_THRESHOLDS

/** Ordered rules — the first match wins. */
const RULES: [PersonaId, (i: PersonaInput) => boolean][] = [
  ['rookie', (i) => i.total === 1],
  ['champion', (i) => i.rank === 1 && i.total >= T.championMinConcerts],
  [
    'driver',
    (i) => i.drove >= T.driverMinDrives && i.drove >= i.total * T.driverMinShare
  ],
  ['ticket-hero', (i) => i.ticketsForOthers >= T.ticketHeroMinTickets],
  [
    'regular',
    (i) =>
      i.topVenueCount >= T.regularMinVisits &&
      i.topVenueCount >= i.total * T.regularMinShare
  ],
  ['genre-nomad', (i) => i.distinctGenres >= T.genreNomadMinGenres],
  [
    'spontaneous',
    (i) =>
      i.averagePlanningDays !== null &&
      i.averagePlanningDays <= T.spontaneousMaxDays
  ],
  [
    'early-planner',
    (i) =>
      i.averagePlanningDays !== null &&
      i.averagePlanningDays >= T.earlyPlannerMinDays
  ]
]

/** The awarded Wrapped title, derived by an ordered rule list. */
export const persona = (input: PersonaInput): Persona => {
  const id = RULES.find(([, matches]) => matches(input))?.[0] ?? 'default'
  return { id, label: PERSONA_LABELS[id] }
}
