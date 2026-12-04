import { describe, expect, it } from 'vitest'

import {
  autoplayWindowYear,
  isWrappedAvailable,
  isWrappedReleased,
  releaseDateFor
} from './wrapped-availability'

const day = (y: number, m: number, d: number, h = 12) =>
  new Date(y, m - 1, d, h)

describe('releaseDateFor', () => {
  it('uses the configured date for 2026 and 15 December otherwise', () => {
    expect(releaseDateFor(2026)).toBe('2026-12-04')
    expect(releaseDateFor(2027)).toBe('2027-12-15')
  })
})

describe('isWrappedReleased', () => {
  it('is released from the start of the release day', () => {
    expect(isWrappedReleased(2026, day(2026, 12, 3, 23))).toBe(false)
    expect(isWrappedReleased(2026, day(2026, 12, 4, 0))).toBe(true)
    expect(isWrappedReleased(2027, day(2027, 12, 14))).toBe(false)
    expect(isWrappedReleased(2027, day(2027, 12, 15))).toBe(true)
  })
})

describe('isWrappedAvailable', () => {
  it('requires release, at least one concert and year ≥ 2026', () => {
    expect(isWrappedAvailable(2026, day(2026, 12, 1), 5)).toBe(false)
    expect(isWrappedAvailable(2026, day(2026, 12, 4), 1)).toBe(true)
    expect(isWrappedAvailable(2026, day(2026, 12, 20), 0)).toBe(false)
    expect(isWrappedAvailable(2025, day(2026, 12, 20), 4)).toBe(false)
    expect(isWrappedAvailable(Number.NaN, day(2026, 12, 20), 4)).toBe(false)
  })

  it('stays available in later years', () => {
    expect(isWrappedAvailable(2026, day(2028, 3, 1), 3)).toBe(true)
  })
})

describe('autoplayWindowYear', () => {
  it.each([
    [day(2026, 12, 3), null],
    [day(2026, 12, 4), 2026],
    [day(2026, 12, 31), 2026],
    [day(2027, 1, 31, 23), 2026],
    [day(2027, 2, 1, 0), null],
    [day(2027, 7, 1), null],
    [day(2027, 12, 14), null],
    [day(2027, 12, 15), 2027],
    [day(2026, 1, 15), null]
  ])('%s → %s', (today, expected) => {
    expect(autoplayWindowYear(today)).toBe(expected)
  })
})
