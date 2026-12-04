import { useCallback, useEffect, useMemo, useRef } from 'react'
import {
  Navigate,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams
} from 'react-router-dom'

import { useAuth } from '@/app/providers/auth.provider'
import { userService } from '@/entities/user'
import { useYearStatsData } from '@/features/year-stats-data'
import { computeWrapped, isWrappedAvailable } from '@/shared/lib/year-stats'
import { WrappedStory } from '@/widgets/wrapped-story'

interface WrappedLocationState {
  from?: string
  autoplay?: boolean
}

const parseYear = (value: string | undefined): number | null =>
  value && /^\d{4}$/.test(value) ? Number(value) : null

/** Full-screen `/wrapped/:year` route (outside MainLayout). */
export const Wrapped = () => {
  const { year: yearParam } = useParams()
  const year = parseYear(yearParam)
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const { concerts, participations, loading, error } = useYearStatsData()

  // Dev-only: `?wrappedPreview=1` bypasses the release date for QA.
  const preview =
    import.meta.env.DEV && searchParams.get('wrappedPreview') === '1'

  const data = useMemo(
    () =>
      year === null || !user
        ? null
        : computeWrapped(concerts, participations, user.uid, year),
    [concerts, participations, user, year]
  )

  const available =
    year !== null &&
    data !== null &&
    (preview
      ? data.total >= 1
      : isWrappedAvailable(year, new Date(), data.total))

  const statsUrl = `/stats?year=${year ?? ''}`
  const from = (location.state as WrappedLocationState | null)?.from

  const close = useCallback(
    () => navigate(from ?? statsUrl, { replace: true }),
    [navigate, from, statsUrl]
  )
  const openStats = useCallback(
    () => navigate(statsUrl, { replace: true }),
    [navigate, statsUrl]
  )

  const marked = useRef(false)
  useEffect(() => {
    if (loading || !available || preview || !user || year === null) return
    if (marked.current) return
    marked.current = true
    userService.markWrappedSeen(user.uid, year).catch(console.error)
  }, [loading, available, preview, user, year])

  if (year === null) return <Navigate to="/stats" replace />

  if (loading || error) {
    return (
      <div
        className="fixed inset-0 flex flex-col items-center justify-center text-center"
        style={{ background: '#05060f', color: '#fff', gap: 16, padding: 24 }}
      >
        {loading ? (
          <p style={{ fontSize: 15, color: 'rgba(255,255,255,0.7)' }}>
            Dein Wrapped wird vorbereitet…
          </p>
        ) : (
          <>
            <p style={{ fontSize: 15, color: '#ff7788' }}>
              Wrapped konnte nicht geladen werden.
            </p>
            <button
              type="button"
              onClick={close}
              className="cursor-pointer font-semibold"
              style={{
                minHeight: 44,
                padding: '0 18px',
                borderRadius: 12,
                border: 0,
                background: 'var(--accent)',
                color: '#05060f'
              }}
            >
              Zurück
            </button>
          </>
        )}
      </div>
    )
  }

  if (!available || !data || !user) return <Navigate to={statsUrl} replace />

  return (
    <WrappedStory
      data={data}
      year={year}
      viewerName={user.displayName}
      onClose={close}
      onOpenStats={openStats}
    />
  )
}
