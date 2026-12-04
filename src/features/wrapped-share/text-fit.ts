export type Measure = (text: string) => number

/**
 * Shortens `text` with a trailing ellipsis until it fits `maxWidth`.
 * `measure` is injected so the logic is testable without a canvas.
 */
export const ellipsize = (
  text: string,
  maxWidth: number,
  measure: Measure
): string => {
  if (measure(text) <= maxWidth) return text
  let lo = 0
  let hi = text.length
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2)
    if (measure(`${text.slice(0, mid).trimEnd()}…`) <= maxWidth) lo = mid
    else hi = mid - 1
  }
  return `${text.slice(0, lo).trimEnd()}…`
}

/**
 * Greedy line wrapping on spaces and after hyphens ("Genre-" / "Nomade").
 * A single piece wider than `maxWidth` stays on its own line (callers shrink
 * the font or ellipsize).
 */
export const wrapText = (
  text: string,
  maxWidth: number,
  measure: Measure
): string[] => {
  const pieces: { text: string; joiner: string }[] = []
  text
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .forEach((word, w) => {
      word.split(/(?<=-)/).forEach((part, p) => {
        pieces.push({ text: part, joiner: p === 0 && w > 0 ? ' ' : '' })
      })
    })

  const lines: string[] = []
  let line = ''
  for (const piece of pieces) {
    const candidate = line ? line + piece.joiner + piece.text : piece.text
    if (!line || measure(candidate) <= maxWidth) {
      line = candidate
    } else {
      lines.push(line)
      line = piece.text
    }
  }
  if (line) lines.push(line)
  return lines
}

export interface FitOptions {
  maxWidth: number
  maxLines: number
  maxSize: number
  minSize: number
  /** Width of `text` at font size `size`. */
  measureAt: (size: number, text: string) => number
}

export interface FittedText {
  size: number
  lines: string[]
}

/**
 * The largest font size (in whole steps from `maxSize` down to `minSize`) at
 * which `text` wraps into at most `maxLines` lines that all fit. Below
 * `minSize` the text is wrapped at `minSize` and the last allowed line is
 * ellipsized — nothing is cut off silently.
 */
export const fitText = (text: string, opts: FitOptions): FittedText => {
  const { maxWidth, maxLines, maxSize, minSize, measureAt } = opts
  for (let size = maxSize; size >= minSize; size -= 1) {
    const measure: Measure = (s) => measureAt(size, s)
    const lines = wrapText(text, maxWidth, measure)
    if (
      lines.length <= maxLines &&
      lines.every((l) => measure(l) <= maxWidth)
    ) {
      return { size, lines }
    }
  }
  const measure: Measure = (s) => measureAt(minSize, s)
  const lines = wrapText(text, maxWidth, measure)
  const kept = lines.slice(0, maxLines)
  const rest = lines.slice(maxLines - 1).join(' ')
  kept[kept.length - 1] = ellipsize(
    lines.length > maxLines ? rest : kept[kept.length - 1],
    maxWidth,
    measure
  )
  return { size: minSize, lines: kept }
}
