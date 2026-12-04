import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { Concert } from '@/entities/concert'
import { Participation } from '@/entities/participation'
import { computeWrapped } from '@/shared/lib/year-stats'

import { theme2026 } from '../themes/theme-2026'
import { SummarySlide } from './summary-slide.ui'
import { SummaryActions } from './types'

const concert = (over: Partial<Concert>): Concert => ({
  id: 'c1',
  band: 'Band',
  openingBands: [],
  genres: ['metalcore'],
  location: 'Mühle Hunziken',
  date: '2026-05-01',
  startTime: '20:00',
  endTime: '23:00',
  doors: '19:00',
  price: 50,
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

const actions = (): SummaryActions => ({
  onShare: vi.fn(),
  shareState: 'idle',
  onRestart: vi.fn(),
  onOpenStats: vi.fn()
})

const renderSlide = (a: SummaryActions) => {
  const data = computeWrapped(
    [concert({ id: 'a' }), concert({ id: 'b', date: '2026-06-01' })],
    [
      part({ concertId: 'a' }),
      part({ concertId: 'b' }),
      part({ concertId: 'a', userId: 'mara', displayName: 'Mara' })
    ],
    'viewer',
    2026
  )
  return render(
    <SummarySlide
      data={data}
      year={2026}
      viewerName="Laurent"
      style={theme2026.slides.summary ?? theme2026.base}
      pass={theme2026.pass}
      actions={a}
    />
  )
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 4, 12))
})
afterEach(() => {
  vi.useRealTimers()
})

describe('SummarySlide', () => {
  it('renders the pass with role and stickers, fully written out', () => {
    renderSlide(actions())
    expect(screen.getByText('Laurent')).toBeTruthy()
    expect(screen.getByText('CH-WRAPPED-2026-0002')).toBeTruthy()
    expect(screen.getByText('Mühle Hunziken')).toBeTruthy()
    expect(screen.getByText('Metalcore')).toBeTruthy()
    expect(screen.getByText('Top-Buddy: Mara')).toBeTruthy()
    const img = screen.getByRole('img', { name: /Backstage-Pass 2026/ })
    expect(img.getAttribute('aria-label')).toContain(
      'Stammlokal Mühle Hunziken'
    )
  })

  it('wires the actions', () => {
    const a = actions()
    renderSlide(a)
    fireEvent.click(screen.getByRole('button', { name: 'Pass teilen' }))
    fireEvent.click(screen.getByRole('button', { name: 'Zur Statistik' }))
    fireEvent.click(screen.getByRole('button', { name: 'Nochmal ansehen' }))
    expect(a.onShare).toHaveBeenCalledTimes(1)
    expect(a.onOpenStats).toHaveBeenCalledTimes(1)
    expect(a.onRestart).toHaveBeenCalledTimes(1)
  })
})
