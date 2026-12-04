/** The app exists since 2026 — there is no retroactive Wrapped before it. */
export const FIRST_WRAPPED_YEAR = 2026

/**
 * Release dates (local, `YYYY-MM-DD`) per Wrapped year. Years not listed are
 * released on 15 December. Lives here (not in the widget themes) so features
 * such as the autoplay trigger can read it without importing widgets.
 */
export const WRAPPED_RELEASE_DATES: Record<number, string> = {
  2026: '2026-12-04'
}

export const releaseDateFor = (year: number): string =>
  WRAPPED_RELEASE_DATES[year] ?? `${year}-12-15`

const parseLocalDate = (iso: string): Date => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

const startOfDay = (d: Date): number =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()

/** True when the local date `today` is on or after the release of `year`. */
export const isWrappedReleased = (year: number, today: Date): boolean =>
  startOfDay(today) >= parseLocalDate(releaseDateFor(year)).getTime()

/**
 * Whether the Wrapped for `year` exists for a viewer with `total` attended
 * concerts in that year.
 */
export const isWrappedAvailable = (
  year: number,
  today: Date,
  total: number
): boolean =>
  Number.isInteger(year) &&
  year >= FIRST_WRAPPED_YEAR &&
  isWrappedReleased(year, today) &&
  total >= 1

/**
 * The Wrapped year whose autoplay window (release date up to and including
 * 31 January of the following year) contains `today`, or null.
 */
export const autoplayWindowYear = (today: Date): number | null => {
  const year = today.getFullYear()
  if (year >= FIRST_WRAPPED_YEAR && isWrappedReleased(year, today)) return year
  const previous = year - 1
  if (today.getMonth() === 0 && previous >= FIRST_WRAPPED_YEAR) {
    return isWrappedReleased(previous, today) ? previous : null
  }
  return null
}
