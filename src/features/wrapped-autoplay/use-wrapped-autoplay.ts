import { useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

import { concertService } from '@/entities/concert'
import { participationService } from '@/entities/participation'
import { userService } from '@/entities/user'
import {
  attendedInYear,
  autoplayWindowYear,
  isWrappedAvailable
} from '@/shared/lib/year-stats'

import { autoplayCandidateYear, isProtectedRoute } from './autoplay-decision'

/**
 * Module-level (not a ref): MainLayout unmounts while the story is open and
 * remounts afterwards, but the check must run only once per user and app
 * session.
 */
const attemptedUids = new Set<string>()

/**
 * Opens the year's Wrapped automatically, once per user and year (tracked in
 * `users/{uid}.wrappedSeen`, set by the Wrapped view). Runs at most once per
 * app session; on a deep link it waits for the next regular route. Outside
 * the autoplay window it costs no reads at all.
 */
export const useWrappedAutoplay = (uid: string | undefined) => {
  const navigate = useNavigate()
  const location = useLocation()

  const currentPath = useRef(location.pathname + location.search)
  currentPath.current = location.pathname + location.search

  useEffect(() => {
    if (!uid || attemptedUids.has(uid)) return
    const today = new Date()
    if (autoplayWindowYear(today) === null) {
      attemptedUids.add(uid)
      return
    }
    // Deep link: try again on the next navigation.
    if (isProtectedRoute(location.pathname)) return
    attemptedUids.add(uid)

    const run = async () => {
      const profile = await userService.getById(uid)
      const year = autoplayCandidateYear({
        today,
        pathname: location.pathname,
        seenYears: profile?.wrappedSeen
      })
      if (year === null) return

      const [concerts, participations] = await Promise.all([
        concertService.getAll(),
        participationService.getAll()
      ])
      const total = attendedInYear(concerts, participations, uid, year).length
      if (!isWrappedAvailable(year, today, total)) return
      // The user may have opened a deep link while we were loading.
      if (isProtectedRoute(currentPath.current)) return

      navigate(`/wrapped/${year}`, {
        state: { from: currentPath.current, autoplay: true }
      })
    }
    run().catch(console.error)
  }, [uid, location.pathname, navigate])
}
