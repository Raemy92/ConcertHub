import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { useAuth } from '@/app/providers/auth.provider'
import { useYearStatsData } from '@/features/year-stats-data'
import {
  availableYears,
  computeYearStats,
  isWrappedAvailable
} from '@/shared/lib/year-stats'
import { YearStatistics } from '@/widgets/year-statistics'

import { WrappedBanner } from './wrapped-banner.ui'
import { YearSelector } from './year-selector.ui'

const currentYear = new Date().getFullYear()

const parseYearParam = (value: string | null): number | null => {
  if (!value || !/^\d{4}$/.test(value)) return null
  return Number(value)
}

export const Statistics = () => {
  const { user } = useAuth()
  const viewerUid = user?.uid ?? ''
  const [searchParams, setSearchParams] = useSearchParams()

  const { concerts, participations, loading, error } = useYearStatsData()
  const [requestedYear, setRequestedYear] = useState(
    () => parseYearParam(searchParams.get('year')) ?? currentYear
  )

  const years = useMemo(
    () => availableYears(concerts, participations, viewerUid),
    [concerts, participations, viewerUid]
  )

  // `?year=` / a selection only sticks when it is one of the offered years.
  const selectedYear = years.includes(requestedYear)
    ? requestedYear
    : currentYear

  const selectYear = (year: number) => {
    setRequestedYear(year)
    setSearchParams({ year: String(year) }, { replace: true })
  }

  const stats = useMemo(
    () => computeYearStats(concerts, participations, viewerUid, selectedYear),
    [concerts, participations, viewerUid, selectedYear]
  )

  const wrappedAvailable = isWrappedAvailable(
    selectedYear,
    new Date(),
    stats.total
  )

  return (
    <div className="px-4 md:px-0" style={{ paddingTop: 8, paddingBottom: 80 }}>
      <div
        className="flex items-center justify-between"
        style={{ marginBottom: 20, gap: 12 }}
      >
        <h1
          className="text-white font-semibold tracking-tight"
          style={{ fontSize: 24, letterSpacing: -0.6 }}
        >
          Statistik
        </h1>
        <YearSelector
          value={selectedYear}
          onChange={selectYear}
          options={years}
        />
      </div>

      {!loading && !error && wrappedAvailable && (
        <WrappedBanner year={selectedYear} />
      )}

      {loading ? (
        <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)' }}>Lädt…</p>
      ) : error ? (
        <p style={{ fontSize: 13, color: '#ff7788' }}>
          Statistik konnte nicht geladen werden.
        </p>
      ) : stats.total === 0 ? (
        <EmptyState year={selectedYear} />
      ) : (
        <YearStatistics stats={stats} />
      )}
    </div>
  )
}

const EmptyState = ({ year }: { year: number }) => (
  <div
    className="flex flex-col items-center text-center"
    style={{
      padding: '48px 24px',
      borderRadius: 16,
      background: 'rgba(255,255,255,0.03)',
      border: '0.5px solid rgba(255,255,255,0.08)',
      gap: 16
    }}
  >
    <p style={{ fontSize: 15, color: 'rgba(255,255,255,0.75)' }}>
      Noch keine besuchten Konzerte in {year}.
    </p>
    <Link
      to="/"
      className="font-semibold"
      style={{
        fontSize: 13,
        padding: '9px 16px',
        borderRadius: 10,
        background: 'var(--accent)',
        color: '#0a1220',
        textDecoration: 'none'
      }}
    >
      Konzerte entdecken
    </Link>
  </div>
)
