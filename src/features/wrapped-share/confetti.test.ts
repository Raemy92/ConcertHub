import { describe, expect, it } from 'vitest'

import { confettiPieces } from './confetti'

describe('confettiPieces', () => {
  it('is deterministic', () => {
    expect(confettiPieces(30, 7)).toEqual(confettiPieces(30, 7))
  })

  it('stays within 0–100 % and covers every region of the area', () => {
    const pieces = confettiPieces(30)
    expect(pieces).toHaveLength(30)
    pieces.forEach((p) => {
      expect(p.x).toBeGreaterThanOrEqual(0)
      expect(p.x).toBeLessThanOrEqual(100)
      expect(p.y).toBeGreaterThanOrEqual(0)
      expect(p.y).toBeLessThanOrEqual(100)
    })
    // every quarter (top/bottom × left/right) gets confetti
    const quadrants = new Set(
      pieces.map((p) => `${p.x < 50 ? 'L' : 'R'}${p.y < 50 ? 'T' : 'B'}`)
    )
    expect(quadrants.size).toBe(4)
    // top and bottom bands are not empty (the reported bug)
    expect(pieces.some((p) => p.y < 15)).toBe(true)
    expect(pieces.some((p) => p.y > 85)).toBe(true)
  })
})
