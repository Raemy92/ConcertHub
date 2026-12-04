export interface ConfettiPiece {
  /** Horizontal position, 0–100 % of the available width. */
  x: number
  /** Vertical position, 0–100 % of the available height (static layout). */
  y: number
  width: number
  height: number
  round: boolean
  /** Index into the theme's confetti colours. */
  color: number
  rotation: number
  /** Fall duration in seconds (animated slide only). */
  duration: number
  /** 0–1: how far into its fall the piece starts (spreads them out at t=0). */
  phase: number
  /** Horizontal sway amplitude in px. */
  sway: number
}

/** Small deterministic PRNG (mulberry32) — same confetti on every render. */
const random = (seed: number) => () => {
  seed |= 0
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

/**
 * Confetti pieces spread evenly over the whole area: positions are stratified
 * (one piece per grid cell, jittered inside it), so no region stays empty on
 * any screen size. Used by the summary slide and the share image.
 */
export const confettiPieces = (count = 30, seed = 2026): ConfettiPiece[] => {
  const rand = random(seed)
  const cols = 5
  const rows = Math.ceil(count / cols)
  return Array.from({ length: count }, (_, i) => {
    const col = i % cols
    const row = Math.floor(i / cols)
    const round = rand() < 0.35
    return {
      x: ((col + 0.1 + rand() * 0.8) / cols) * 100,
      y: ((row + 0.1 + rand() * 0.8) / rows) * 100,
      width: round ? 9 : 6 + Math.round(rand() * 3),
      height: round ? 9 : 13 + Math.round(rand() * 6),
      round,
      color: Math.floor(rand() * 5),
      rotation: Math.round(rand() * 180 - 90),
      duration: 7 + rand() * 6,
      phase: rand(),
      sway: 12 + Math.round(rand() * 22)
    }
  })
}
