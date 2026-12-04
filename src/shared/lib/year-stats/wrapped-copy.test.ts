import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { Concert } from '@/entities/concert'
import { Participation } from '@/entities/participation'

import { computeWrapped } from './wrapped'
import {
  deltaLine,
  formatChf,
  genreLabel,
  rankLine,
  wrappedPass
} from './wrapped-copy'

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

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 4, 12))
})
afterEach(() => {
  vi.useRealTimers()
})

describe('copy helpers', () => {
  it('formats genres, prices and deltas', () => {
    expect(genreLabel('post-hardcore')).toBe('Post-Hardcore')
    expect(genreLabel('progressive metal')).toBe('Progressive Metal')
    expect(formatChf(479.6)).toMatch(/^CHF\s?480$/)
    expect(deltaLine(3, 2026)).toBe('3 mehr als 2025')
    expect(deltaLine(-2, 2026)).toBe('2 weniger als 2025')
    expect(deltaLine(null, 2026)).toBeNull()
  })

  it('words the rank without collective nouns', () => {
    expect(rankLine(null)).toBeNull()
    expect(rankLine({ rank: 1, of: 1, ahead: [] })).toBeNull()
    expect(rankLine({ rank: 1, of: 9, ahead: [] })).toBe(
      'Niemand war öfter dabei als du.'
    )
    expect(
      rankLine({
        rank: 2,
        of: 9,
        ahead: [{ uid: 'm', displayName: 'Mara Muster', total: 9 }]
      })
    ).toBe('Nur Mara war öfter unterwegs.')
    expect(
      rankLine({
        rank: 4,
        of: 9,
        ahead: [
          { uid: 'j', displayName: 'Jonas', total: 8 },
          { uid: 'm', displayName: 'Mara', total: 9 }
        ]
      })
    ).toBe('Knapp hinter Jonas.')
  })
})

describe('wrappedPass', () => {
  it('fills the pass and all stickers for a rich year', () => {
    const concerts = [
      concert({
        id: 'a',
        band: 'Architects',
        openingBands: ['Polaris'],
        genres: ['metalcore'],
        location: 'Mühle Hunziken',
        date: '2026-05-01',
        price: 60
      }),
      concert({
        id: 'b',
        genres: ['metalcore'],
        location: 'Mühle Hunziken',
        date: '2026-06-01',
        price: 45
      })
    ]
    const participations = [
      part({ concertId: 'a' }),
      part({ concertId: 'b' }),
      part({ concertId: 'a', userId: 'mara', displayName: 'Mara' })
    ]
    const pass = wrappedPass(
      computeWrapped(concerts, participations, 'viewer', 2026),
      2026,
      'Laurent Raemy'
    )
    expect(pass.code).toBe('CH-WRAPPED-2026-0002')
    expect(pass.initials).toBe('LR')
    expect(pass.name).toBe('Laurent')
    expect(pass.chips).toEqual(['3 Bands', '1 Location'])
    expect(pass.genre).toBe('Metalcore')
    expect(pass.venue).toEqual({ name: 'Mühle Hunziken', count: 2 })
    expect(pass.spending).toMatch(/105$/)
    expect(pass.buddy).toBe('Mara')
  })

  it('leaves stickers without data empty', () => {
    const pass = wrappedPass(
      computeWrapped(
        [concert({ id: 'a', location: 'Z7', date: '2026-05-01' })],
        [part({ concertId: 'a' })],
        'viewer',
        2026
      ),
      2026,
      'Laurent'
    )
    expect(pass.role).toBe('Konzert-Rookie')
    expect(pass.initials).toBe('LA')
    expect(pass.genre).toBeNull()
    expect(pass.venue).toBeNull() // a single visit is no "Stammlokal"
    expect(pass.spending).toBeNull()
    expect(pass.buddy).toBeNull()
  })
})
