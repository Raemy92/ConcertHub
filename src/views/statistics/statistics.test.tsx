import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { Concert } from '@/entities/concert'
import { Participation } from '@/entities/participation'

import { Statistics } from './statistics.ui'

const data = vi.hoisted(() => ({
  concerts: [] as Concert[],
  participations: [] as Participation[]
}))

vi.mock('@/app/providers/auth.provider', () => ({
  useAuth: () => ({ user: { uid: 'viewer', displayName: 'Laurent' } })
}))

vi.mock('@/features/year-stats-data', () => ({
  useYearStatsData: () => ({
    concerts: data.concerts,
    participations: data.participations,
    loading: false,
    error: false
  })
}))

vi.mock('@/widgets/year-statistics', () => ({
  YearStatistics: () => <div data-testid="tiles" />
}))

const concert = (id: string, date: string): Concert => ({
  id,
  band: 'Band',
  openingBands: [],
  genres: [],
  location: 'Z7',
  date,
  startTime: '20:00',
  endTime: '23:00',
  doors: '19:00',
  price: 0,
  createdBy: 'u1',
  createdAt: 0,
  updatedAt: 0,
  isArchived: false
})

const renderAt = (url: string) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <Statistics />
    </MemoryRouter>
  )

const selectedYear = () =>
  (screen.getByLabelText('Jahr auswählen') as HTMLSelectElement).value

const banner = () => screen.queryByRole('link', { name: /ConcertHub Wrapped/ })

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  data.concerts = [concert('a', '2026-10-12'), concert('old', '2025-05-01')]
  data.participations = [
    { concertId: 'a', userId: 'viewer', isDriver: false, joinedAt: 0 },
    { concertId: 'old', userId: 'viewer', isDriver: false, joinedAt: 0 }
  ]
})
afterEach(() => {
  vi.useRealTimers()
})

describe('Statistics – Wrapped banner', () => {
  it('shows the banner once the year is released', () => {
    vi.setSystemTime(new Date(2026, 11, 4, 12))
    renderAt('/stats')
    expect(banner()?.getAttribute('href')).toBe('/wrapped/2026')
  })

  it('hides the banner before the release date', () => {
    vi.setSystemTime(new Date(2026, 11, 3, 12))
    renderAt('/stats')
    expect(banner()).toBeNull()
  })

  it('hides the banner without attended concerts', () => {
    vi.setSystemTime(new Date(2026, 11, 20, 12))
    data.participations = []
    renderAt('/stats')
    expect(banner()).toBeNull()
  })

  it('never shows a banner for years before 2026', () => {
    vi.setSystemTime(new Date(2026, 11, 20, 12))
    renderAt('/stats?year=2025')
    expect(selectedYear()).toBe('2025')
    expect(banner()).toBeNull()
  })
})

describe('Statistics – ?year= preselection', () => {
  beforeEach(() => {
    vi.setSystemTime(new Date(2026, 11, 20, 12))
  })

  it('preselects a year from the query parameter', () => {
    renderAt('/stats?year=2025')
    expect(selectedYear()).toBe('2025')
  })

  it('falls back to the current year for unknown years', () => {
    renderAt('/stats?year=1999')
    expect(selectedYear()).toBe('2026')
  })

  it('ignores garbage values', () => {
    renderAt('/stats?year=abc')
    expect(selectedYear()).toBe('2026')
  })
})
