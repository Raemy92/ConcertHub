import { useEffect, useState } from 'react'

import { Concert, concertService } from '@/entities/concert'
import { Participation, participationService } from '@/entities/participation'

export interface YearStatsData {
  concerts: Concert[]
  participations: Participation[]
  loading: boolean
  error: boolean
}

/**
 * One-shot load of the whole `concerts` (incl. archived) and `participations`
 * (all users) collections — the input for every year-stats computation. A
 * yearly retrospective is a snapshot, so no realtime listeners.
 */
export const useYearStatsData = (): YearStatsData => {
  const [concerts, setConcerts] = useState<Concert[]>([])
  const [participations, setParticipations] = useState<Participation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(false)
    Promise.all([concertService.getAll(), participationService.getAll()])
      .then(([allConcerts, allParticipations]) => {
        if (!active) return
        setConcerts(allConcerts)
        setParticipations(allParticipations)
      })
      .catch((e) => {
        console.error(e)
        if (active) setError(true)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  return { concerts, participations, loading, error }
}
