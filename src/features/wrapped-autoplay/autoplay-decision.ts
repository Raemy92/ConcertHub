import { autoplayWindowYear } from '@/shared/lib/year-stats'

/**
 * Routes that must never be interrupted by the story: deep links into a
 * concert (e.g. opened from a push notification) and the story itself.
 */
export const isProtectedRoute = (pathname: string): boolean =>
  /^\/(archive\/)?concert\//.test(pathname) || pathname.startsWith('/wrapped')

export interface AutoplayCandidateInput {
  today: Date
  pathname: string
  /** `users/{uid}.wrappedSeen`; undefined = nothing seen yet. */
  seenYears: number[] | undefined
}

/**
 * The Wrapped year that should autoplay before looking at concert data, or
 * null: today must be inside an autoplay window, the year must not be seen
 * yet, and the current route must not be a deep link.
 */
export const autoplayCandidateYear = ({
  today,
  pathname,
  seenYears
}: AutoplayCandidateInput): number | null => {
  const year = autoplayWindowYear(today)
  if (year === null) return null
  if (seenYears?.includes(year)) return null
  if (isProtectedRoute(pathname)) return null
  return year
}
