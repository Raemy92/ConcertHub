import { describe, expect, it } from 'vitest'

import { autoplayCandidateYear, isProtectedRoute } from './autoplay-decision'

const day = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12)

describe('isProtectedRoute', () => {
  it.each([
    ['/concert/abc', true],
    ['/archive/concert/abc', true],
    ['/wrapped/2026', true],
    ['/', false],
    ['/archive', false],
    ['/stats', false],
    ['/settings', false]
  ])('%s → %s', (path, expected) => {
    expect(isProtectedRoute(path)).toBe(expected)
  })
})

describe('autoplayCandidateYear', () => {
  const base = { pathname: '/', seenYears: undefined }

  it('returns the year inside the window when not seen yet', () => {
    expect(autoplayCandidateYear({ ...base, today: day(2026, 12, 4) })).toBe(
      2026
    )
    expect(autoplayCandidateYear({ ...base, today: day(2027, 1, 20) })).toBe(
      2026
    )
  })

  it('is null outside the window', () => {
    expect(
      autoplayCandidateYear({ ...base, today: day(2026, 12, 3) })
    ).toBeNull()
    expect(
      autoplayCandidateYear({ ...base, today: day(2027, 2, 5) })
    ).toBeNull()
  })

  it('is null when the year was already seen (e.g. on another device)', () => {
    expect(
      autoplayCandidateYear({
        ...base,
        today: day(2026, 12, 10),
        seenYears: [2026]
      })
    ).toBeNull()
  })

  it('ignores other seen years', () => {
    expect(
      autoplayCandidateYear({
        ...base,
        today: day(2027, 12, 20),
        seenYears: [2026]
      })
    ).toBe(2027)
  })

  it('never hijacks a deep link', () => {
    expect(
      autoplayCandidateYear({
        ...base,
        today: day(2026, 12, 10),
        pathname: '/concert/abc'
      })
    ).toBeNull()
  })
})
