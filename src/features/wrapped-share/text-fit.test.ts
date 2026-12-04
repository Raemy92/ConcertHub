import { describe, expect, it } from 'vitest'

import { ellipsize, fitText, wrapText } from './text-fit'

// 10 px per character — easy to reason about.
const measure = (s: string) => s.length * 10
// width scales with the font size: 0.6 em per character
const measureAt = (size: number, s: string) => s.length * size * 0.6

describe('ellipsize', () => {
  it('keeps text that fits', () => {
    expect(ellipsize('Z7 Pratteln', 200, measure)).toBe('Z7 Pratteln')
  })

  it('shortens with an ellipsis to the available width', () => {
    const result = ellipsize('Konzertfabrik Z7 Pratteln', 100, measure)
    expect(result).toBe('Konzertfa…')
    expect(measure(result)).toBeLessThanOrEqual(100)
  })

  it('does not leave a trailing space before the ellipsis', () => {
    expect(ellipsize('Ab cdefgh', 40, measure)).toBe('Ab…')
  })
})

describe('wrapText', () => {
  it('wraps on spaces', () => {
    expect(wrapText('Mühle Hunziken Rubigen', 150, measure)).toEqual([
      'Mühle Hunziken',
      'Rubigen'
    ])
  })

  it('breaks after hyphens when needed', () => {
    expect(wrapText('Genre-Nomade', 80, measure)).toEqual(['Genre-', 'Nomade'])
  })

  it('keeps hyphenated words together when they fit', () => {
    expect(wrapText('Genre-Nomade', 200, measure)).toEqual(['Genre-Nomade'])
  })

  it('keeps an over-long single piece on its own line', () => {
    expect(wrapText('Ab Riesenwortohnepause', 100, measure)).toEqual([
      'Ab',
      'Riesenwortohnepause'
    ])
  })
})

describe('fitText', () => {
  const base = {
    maxWidth: 246,
    maxLines: 2,
    maxSize: 30,
    minSize: 18,
    measureAt
  }

  it('keeps the maximum size when it fits on one line', () => {
    expect(fitText('Stammgast', base)).toEqual({
      size: 30,
      lines: ['Stammgast']
    })
  })

  it('wraps "Genre-Nomade" instead of cutting it', () => {
    // 12 chars × 30 × 0.6 = 216 → fits on one line at 30
    expect(fitText('Genre-Nomade', base).lines.join('')).toBe('Genre-Nomade')
    const narrow = fitText('Genre-Nomade', { ...base, maxWidth: 150 })
    expect(narrow.lines).toEqual(['Genre-', 'Nomade'])
    expect(narrow.size).toBe(30)
  })

  it('shrinks the font before giving up', () => {
    const result = fitText('Fahrdienst-Legende', {
      ...base,
      maxWidth: 220,
      maxLines: 1
    })
    expect(result.lines).toEqual(['Fahrdienst-Legende'])
    expect(measureAt(result.size, result.lines[0])).toBeLessThanOrEqual(220)
    expect(result.size).toBe(20)
  })

  it('ellipsizes only when even the minimum size does not fit', () => {
    const result = fitText('Ein wirklich sehr langer Locationname mit Zusatz', {
      ...base,
      maxWidth: 100,
      maxLines: 2,
      minSize: 14
    })
    expect(result.size).toBe(14)
    expect(result.lines).toHaveLength(2)
    expect(result.lines[1].endsWith('…')).toBe(true)
    result.lines.forEach((l) =>
      expect(measureAt(14, l)).toBeLessThanOrEqual(100)
    )
  })
})
