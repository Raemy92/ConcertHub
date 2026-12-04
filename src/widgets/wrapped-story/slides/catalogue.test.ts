import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { Concert } from '@/entities/concert'
import { Participation } from '@/entities/participation'
import { computeWrapped } from '@/shared/lib/year-stats'

import { buildSequence } from './catalogue'

const concert = (over: Partial<Concert>): Concert => ({
  id: 'c1',
  band: 'Band',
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

const ids = (concerts: Concert[], participations: Participation[]) =>
  buildSequence(computeWrapped(concerts, participations, 'viewer', 2026)).map(
    (s) => s.id
  )

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 4, 12))
})
afterEach(() => {
  vi.useRealTimers()
})

describe('buildSequence', () => {
  it('shows the full story for a rich year', () => {
    const concerts = [
      concert({
        id: 'a',
        band: 'Architects',
        genres: ['metalcore'],
        location: 'Z7',
        date: '2026-10-12',
        price: 60
      }),
      concert({
        id: 'b',
        band: 'Thrice',
        genres: ['post-hardcore'],
        location: 'Z7',
        date: '2026-10-20',
        price: 45
      }),
      concert({ id: 'up', band: 'Spiritbox', date: '2026-12-20' })
    ]
    const participations = [
      part({
        concertId: 'a',
        isDriver: true,
        availableSeats: 3,
        joinedAt: new Date(2026, 8, 1).getTime()
      }),
      part({ concertId: 'b', joinedAt: new Date(2026, 9, 1).getTime() }),
      part({ concertId: 'up' }),
      part({ concertId: 'a', userId: 'mara', displayName: 'Mara' }),
      part({ concertId: 'b', userId: 'mara', displayName: 'Mara' })
    ]
    expect(ids(concerts, participations)).toEqual([
      'intro',
      'concerts',
      'bands',
      'genre',
      'month',
      'venues',
      'buddies',
      'carpool',
      'spending',
      'planning',
      'concert-of-the-year',
      'upcoming',
      'summary'
    ])
  })

  it('skips slides without data', () => {
    const concerts = [
      concert({ id: 'a', date: '2026-02-01', location: '' }),
      concert({ id: 'b', date: '2026-03-01', location: '' })
    ]
    const participations = [part({ concertId: 'a' }), part({ concertId: 'b' })]
    expect(ids(concerts, participations)).toEqual([
      'intro',
      'concerts',
      'bands',
      'month',
      'summary'
    ])
  })

  it('uses the rookie path for exactly one concert', () => {
    const concerts = [
      concert({ id: 'a', genres: ['indie'], date: '2026-05-01' }),
      concert({ id: 'up', date: '2026-12-24' })
    ]
    const participations = [
      part({ concertId: 'a' }),
      part({ concertId: 'up' }),
      part({ concertId: 'a', userId: 'mara', displayName: 'Mara' })
    ]
    expect(ids(concerts, participations)).toEqual([
      'intro',
      'rookie',
      'genre',
      'buddies',
      'upcoming',
      'summary'
    ])
  })
})
