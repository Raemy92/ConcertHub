import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { Concert } from '@/entities/concert'
import { Participation } from '@/entities/participation'

import { bandsSeen } from './bands-seen'
import { concertOfTheYear } from './concert-of-the-year'
import { genreRanking } from './genre-ranking'
import { groupRank } from './group-rank'
import { monthCounts } from './month-counts'
import { persona, PersonaInput } from './persona'
import { planningStyle } from './planning-style'
import { previousYearDelta } from './previous-year-delta'
import { spending } from './spending'
import { ticketsForOthers } from './tickets-for-others'
import { topVenue, venueRanking } from './top-venue'
import { upcomingInYear } from './upcoming-in-year'
import { computeWrapped } from './wrapped'

const concert = (over: Partial<Concert>): Concert => ({
  id: over.id ?? 'c1',
  band: over.band ?? 'Band',
  openingBands: [],
  genres: [],
  location: 'Venue',
  date: '2026-03-10',
  startTime: '20:00',
  endTime: '23:00',
  doors: '19:00',
  price: 0,
  createdBy: 'u1',
  createdAt: 0,
  updatedAt: 0,
  isArchived: false,
  ...over
})

const part = (over: Partial<Participation>): Participation => ({
  userId: 'viewer',
  isDriver: false,
  joinedAt: 0,
  ...over
})

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 4, 12)) // 2026-12-04 local
})
afterEach(() => {
  vi.useRealTimers()
})

describe('bandsSeen', () => {
  it('returns zeros on empty input', () => {
    expect(bandsSeen([])).toEqual({
      total: 0,
      headliners: 0,
      openers: 0,
      names: []
    })
  })

  it('de-duplicates case-insensitively, first spelling wins, headliner wins', () => {
    const result = bandsSeen([
      concert({
        id: '2',
        date: '2026-05-01',
        band: 'thrice',
        openingBands: ['Polaris']
      }),
      concert({
        id: '1',
        date: '2026-02-01',
        band: 'Architects',
        openingBands: [' Thrice ', 'Landmvrks', '']
      })
    ])
    expect(result.names).toEqual([
      'Architects',
      'Thrice',
      'Landmvrks',
      'Polaris'
    ])
    expect(result.total).toBe(4)
    expect(result.headliners).toBe(2) // Architects + Thrice (headlined later)
    expect(result.openers).toBe(2)
  })
})

describe('venueRanking / topVenue', () => {
  it('returns null / [] without locations', () => {
    expect(topVenue([])).toBeNull()
    expect(venueRanking([concert({ location: '  ' })])).toEqual([])
  })

  it('ranks by count, ties by most recent visit', () => {
    const attended = [
      concert({ id: '1', location: 'Z7', date: '2026-01-10' }),
      concert({ id: '2', location: 'Dynamo', date: '2026-06-10' }),
      concert({ id: '3', location: 'Z7 ', date: '2026-03-10' }),
      concert({ id: '4', location: 'Komplex', date: '2026-02-10' }),
      concert({ id: '5', location: 'Komplex', date: '2026-04-10' }),
      concert({ id: '6', location: 'Dynamo', date: '2026-07-10' })
    ]
    expect(venueRanking(attended).map((v) => v.name)).toEqual([
      'Dynamo',
      'Komplex',
      'Z7'
    ])
    expect(topVenue(attended)).toEqual({ name: 'Dynamo', count: 2 })
  })
})

describe('spending', () => {
  it('sums finite prices and ignores the rest', () => {
    expect(spending([])).toBe(0)
    expect(
      spending([
        concert({ price: 49.9 }),
        concert({ price: 60 }),
        concert({ price: Number.NaN })
      ])
    ).toBeCloseTo(109.9)
  })
})

describe('ticketsForOthers', () => {
  it('counts tickets the viewer bought for others on attended concerts', () => {
    const attended = [concert({ id: 'a' }), concert({ id: 'b' })]
    const participations = [
      part({ concertId: 'a', userId: 'viewer', ticketPurchasedBy: 'viewer' }),
      part({ concertId: 'a', userId: 'mara', ticketPurchasedBy: 'viewer' }),
      part({ concertId: 'b', userId: 'jonas', ticketPurchasedBy: 'viewer' }),
      part({ concertId: 'b', userId: 'seline', ticketPurchasedBy: 'mara' }),
      part({ concertId: 'x', userId: 'tim', ticketPurchasedBy: 'viewer' })
    ]
    expect(ticketsForOthers(attended, participations, 'viewer')).toBe(2)
  })
})

describe('planningStyle', () => {
  it('returns null without usable joinedAt', () => {
    expect(
      planningStyle(
        [concert({ id: 'a' })],
        [part({ concertId: 'a' })],
        'viewer'
      )
    ).toBeNull()
  })

  it('averages lead days and finds the most spontaneous join', () => {
    const a = concert({ id: 'a', date: '2026-03-31' })
    const b = concert({ id: 'b', date: '2026-06-10' })
    const c = concert({ id: 'c', date: '2026-08-02' })
    const result = planningStyle(
      [a, b, c],
      [
        part({ concertId: 'a', joinedAt: new Date(2026, 2, 1, 22).getTime() }),
        part({ concertId: 'b', joinedAt: new Date(2026, 5, 9, 8).getTime() }),
        part({ concertId: 'c', joinedAt: new Date(2026, 7, 5).getTime() }),
        part({
          concertId: 'a',
          userId: 'other',
          joinedAt: new Date(2026, 2, 30).getTime()
        })
      ],
      'viewer'
    )
    // a: 30 days, b: 1 day, c: joined after the date → clamped to 0
    expect(result?.averageDays).toBe(Math.round(31 / 3))
    expect(result?.mostSpontaneous.concert.id).toBe('c')
    expect(result?.mostSpontaneous.days).toBe(0)
  })
})

describe('groupRank', () => {
  const concerts = [
    concert({ id: '1', date: '2026-01-10' }),
    concert({ id: '2', date: '2026-02-10' }),
    concert({ id: '3', date: '2026-03-10' }),
    concert({ id: 'future', date: '2026-12-20' }),
    concert({ id: 'old', date: '2025-05-10' })
  ]

  it('returns null when the viewer attended nothing', () => {
    expect(groupRank(concerts, [], 'viewer', 2026)).toBeNull()
  })

  it('ranks with competition ranking and lists users ahead, closest first', () => {
    const participations = [
      ...['1', '2', '3'].map((id) =>
        part({ concertId: id, userId: 'mara', displayName: 'Mara' })
      ),
      ...['1', '2'].map((id) =>
        part({ concertId: id, userId: 'jonas', displayName: 'Jonas' })
      ),
      part({ concertId: '1', userId: 'viewer' }),
      part({ concertId: 'future', userId: 'viewer' }),
      part({ concertId: 'old', userId: 'viewer' }),
      part({ concertId: '1', userId: 'tim', displayName: 'Tim' })
    ]
    const result = groupRank(concerts, participations, 'viewer', 2026)
    expect(result?.rank).toBe(3)
    expect(result?.of).toBe(4)
    expect(result?.ahead.map((u) => u.displayName)).toEqual(['Jonas', 'Mara'])
  })

  it('shares rank 1 on a tie at the top', () => {
    const participations = [
      part({ concertId: '1', userId: 'viewer' }),
      part({ concertId: '1', userId: 'mara' })
    ]
    expect(groupRank(concerts, participations, 'viewer', 2026)).toEqual({
      rank: 1,
      of: 2,
      ahead: []
    })
  })
})

describe('concertOfTheYear', () => {
  it('returns null on empty input', () => {
    expect(concertOfTheYear([], [])).toBeNull()
  })

  it('picks the concert with most participants, ties → later date', () => {
    const a = concert({ id: 'a', date: '2026-02-01' })
    const b = concert({ id: 'b', date: '2026-09-01' })
    const participations = [
      part({ concertId: 'a', userId: 'viewer' }),
      part({ concertId: 'a', userId: 'mara' }),
      part({ concertId: 'b', userId: 'viewer' }),
      part({ concertId: 'b', userId: 'jonas', displayName: 'Jonas' })
    ]
    const result = concertOfTheYear([a, b], participations)
    expect(result?.concert.id).toBe('b')
    expect(result?.participantCount).toBe(2)
    expect(result?.participants.map((p) => p.uid)).toEqual(['viewer', 'jonas'])
  })
})

describe('previousYearDelta', () => {
  const concerts = [
    concert({ id: 'p1', date: '2025-03-01' }),
    concert({ id: 'c1', date: '2026-03-01' }),
    concert({ id: 'c2', date: '2026-04-01' })
  ]

  it('is null without attended concerts in the previous year', () => {
    expect(
      previousYearDelta(
        concerts,
        [part({ concertId: 'c1' }), part({ concertId: 'c2' })],
        'viewer',
        2026
      )
    ).toBeNull()
  })

  it('returns the difference otherwise', () => {
    expect(
      previousYearDelta(
        concerts,
        ['p1', 'c1', 'c2'].map((id) => part({ concertId: id })),
        'viewer',
        2026
      )
    ).toBe(1)
  })
})

describe('upcomingInYear', () => {
  it('lists joined concerts from today on within the year, ascending', () => {
    const concerts = [
      concert({ id: 'past', date: '2026-12-03' }),
      concert({ id: 'today', date: '2026-12-04' }),
      concert({ id: 'later', date: '2026-12-28' }),
      concert({ id: 'notJoined', date: '2026-12-20' }),
      concert({ id: 'nextYear', date: '2027-01-05' })
    ]
    const participations = ['past', 'today', 'later', 'nextYear'].map((id) =>
      part({ concertId: id })
    )
    expect(
      upcomingInYear(concerts, participations, 'viewer', 2026).map((c) => c.id)
    ).toEqual(['today', 'later'])
  })
})

describe('genreRanking / monthCounts', () => {
  it('ranks genres by count then name', () => {
    expect(
      genreRanking([
        concert({ genres: ['metalcore', 'post-hardcore'] }),
        concert({ genres: ['metalcore'] }),
        concert({ genres: ['djent'] })
      ])
    ).toEqual([
      { genre: 'metalcore', count: 2 },
      { genre: 'djent', count: 1 },
      { genre: 'post-hardcore', count: 1 }
    ])
  })

  it('counts concerts per month', () => {
    const counts = monthCounts([
      concert({ date: '2026-01-05' }),
      concert({ date: '2026-10-01' }),
      concert({ date: '2026-10-20' }),
      concert({ date: 'nope' })
    ])
    expect(counts).toHaveLength(12)
    expect(counts[0]).toBe(1)
    expect(counts[9]).toBe(2)
  })
})

describe('persona', () => {
  const base: PersonaInput = {
    total: 6,
    rank: 3,
    drove: 0,
    ticketsForOthers: 0,
    topVenueCount: 1,
    distinctGenres: 2,
    averagePlanningDays: 30
  }

  it('awards the rookie title for exactly one concert', () => {
    expect(persona({ ...base, total: 1, rank: 1, drove: 1 }).id).toBe('rookie')
  })

  it('applies rules in order: driver beats ticket hero', () => {
    const result = persona({ ...base, drove: 4, ticketsForOthers: 6 })
    expect(result).toEqual({ id: 'driver', label: 'Fahrdienst-Legende' })
  })

  it('awards champion only from three concerts on', () => {
    expect(persona({ ...base, rank: 1 }).id).toBe('champion')
    expect(persona({ ...base, total: 2, rank: 1 }).id).toBe('default')
  })

  it.each([
    [{ ticketsForOthers: 5 }, 'ticket-hero'],
    [{ topVenueCount: 4 }, 'regular'],
    [{ distinctGenres: 6 }, 'genre-nomad'],
    [{ averagePlanningDays: 7 }, 'spontaneous'],
    [{ averagePlanningDays: 60 }, 'early-planner'],
    [{ averagePlanningDays: null }, 'default']
  ] as [Partial<PersonaInput>, string][])('%o → %s', (over, id) => {
    expect(persona({ ...base, ...over }).id).toBe(id)
  })

  it('needs half of the concerts for driver and regular', () => {
    expect(persona({ ...base, total: 10, drove: 4 }).id).toBe('default')
    expect(persona({ ...base, total: 10, topVenueCount: 4 }).id).toBe('default')
  })
})

describe('computeWrapped', () => {
  it('composes all aggregates for a seeded year', () => {
    const concerts = [
      concert({
        id: 'a',
        band: 'Architects',
        openingBands: ['Polaris'],
        genres: ['metalcore'],
        location: 'Z7',
        date: '2026-10-12',
        price: 60
      }),
      concert({
        id: 'b',
        band: 'Thrice',
        genres: ['post-hardcore', 'metalcore'],
        location: 'Dynamo',
        date: '2026-10-20',
        price: 45
      }),
      concert({ id: 'up', band: 'Spiritbox', date: '2026-12-15' })
    ]
    const participations = [
      part({
        concertId: 'a',
        isDriver: true,
        availableSeats: 3,
        joinedAt: new Date(2026, 8, 12).getTime()
      }),
      part({ concertId: 'b', joinedAt: new Date(2026, 9, 19).getTime() }),
      part({ concertId: 'up' }),
      part({
        concertId: 'a',
        userId: 'mara',
        displayName: 'Mara',
        ticketPurchasedBy: 'viewer'
      }),
      part({ concertId: 'b', userId: 'mara', displayName: 'Mara' })
    ]

    const w = computeWrapped(concerts, participations, 'viewer', 2026)
    expect(w.total).toBe(2)
    expect(w.bands.total).toBe(3)
    expect(w.genreRanking[0]).toEqual({ genre: 'metalcore', count: 2 })
    expect(w.distinctGenres).toBe(2)
    expect(w.monthCounts[9]).toBe(2)
    expect(w.spending).toBe(105)
    expect(w.ticketsForOthers).toBe(1)
    expect(w.planning?.mostSpontaneous.concert.id).toBe('b')
    expect(w.groupRank).toEqual({ rank: 1, of: 2, ahead: [] })
    expect(w.concertOfTheYear?.concert.id).toBe('b')
    expect(w.previousYearDelta).toBeNull()
    expect(w.upcoming.map((c) => c.id)).toEqual(['up'])
    expect(w.topBuddies[0].displayName).toBe('Mara')
    expect(w.persona.id).toBe('default')
  })
})
