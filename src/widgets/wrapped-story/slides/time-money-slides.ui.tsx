import { formatChf, formatDayMonth, plural } from '@/shared/lib/year-stats'

import { Body, Box, Display, Eyebrow, Kicker } from './parts.ui'
import { SlideProps } from './types'

const MAX_UPCOMING = 4
const SPONTANEOUS_BOX_MAX_DAYS = 14

export const SpendingSlide = ({ data, style }: SlideProps) => {
  const tickets = data.ticketsForOthers
  if (data.spending <= 0) {
    return (
      <>
        <Kicker>Für andere besorgt</Kicker>
        <Display size="lg" color={style.accent}>
          {tickets}
        </Display>
        <Kicker>{tickets === 1 ? 'Ticket.' : 'Tickets.'} Ehrensache.</Kicker>
      </>
    )
  }
  return (
    <>
      <Kicker>In Live-Musik investiert</Kicker>
      <Display size="md" color={style.accent}>
        {formatChf(data.spending)}
      </Display>
      <Body color={style.muted}>
        Ticketpreise{' '}
        {data.total === 1 ? 'deines Konzerts' : `deiner ${data.total} Konzerte`}
        . Jeder Franken gut angelegt.
      </Body>
      {tickets > 0 && (
        <Box background={style.surface} style={{ marginTop: 18 }}>
          <span className="wrapped-display" style={{ fontSize: 34 }}>
            {tickets}
          </span>
          <span style={{ fontSize: 15, fontWeight: 600 }}>
            {tickets === 1 ? 'Ticket' : 'Tickets'} für andere gekauft.
            Ehrensache.
          </span>
        </Box>
      )}
    </>
  )
}

const quipFor = (averageDays: number): string => {
  if (averageDays <= 7) return 'Spontan ist dein zweiter Vorname.'
  if (averageDays >= 60) return 'Dein Kalender kennt das nächste Jahr schon.'
  return 'Gut geplant ist halb gerockt.'
}

const leadText = (days: number): string => {
  if (days === 0) return 'Am Konzerttag selbst'
  if (days === 1) return '1 Tag vorher'
  return `${days} Tage vorher`
}

export const PlanningSlide = ({ data, style }: SlideProps) => {
  const planning = data.planning
  if (!planning) return null
  const { averageDays, mostSpontaneous } = planning
  return (
    <>
      <Kicker>Zugesagt hast du im Schnitt</Kicker>
      <Display size="md">{plural(averageDays, 'Tag', 'Tage')}</Display>
      <Kicker>vor dem Konzert.</Kicker>
      <Body color={style.muted}>{quipFor(averageDays)}</Body>
      {mostSpontaneous.days <= SPONTANEOUS_BOX_MAX_DAYS && (
        <Box background={style.surface} style={{ marginTop: 14 }}>
          <Eyebrow style={{ fontSize: 13 }}>Spontanste Zusage</Eyebrow>
          <span style={{ fontSize: 18, fontWeight: 700 }}>
            {leadText(mostSpontaneous.days)}: {mostSpontaneous.concert.band}
          </span>
        </Box>
      )}
    </>
  )
}

export const UpcomingSlide = ({ data, style }: SlideProps) => {
  const upcoming = data.upcoming
  const shown = upcoming.slice(0, MAX_UPCOMING)
  const rest = upcoming.length - shown.length
  return (
    <>
      <Kicker>Und es ist noch nicht vorbei</Kicker>
      <Display size="lg" color={style.accent}>
        +{upcoming.length}
      </Display>
      <Kicker>
        {upcoming.length === 1 ? 'Konzert' : 'Konzerte'} bis Silvester:
      </Kicker>
      <ul
        style={{
          margin: '10px 0 0',
          padding: 0,
          listStyle: 'none',
          display: 'flex',
          flexDirection: 'column',
          gap: 8
        }}
      >
        {shown.map((c) => (
          <li
            key={c.id}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: 12,
              padding: '12px 14px',
              borderRadius: 14,
              background: style.surface,
              fontSize: 16
            }}
          >
            <span
              style={{ fontWeight: 700, minWidth: 0, overflowWrap: 'anywhere' }}
            >
              {c.band}
            </span>
            <span style={{ flexShrink: 0 }}>{formatDayMonth(c.date)}</span>
          </li>
        ))}
        {rest > 0 && (
          <li style={{ fontSize: 15, color: style.muted }}>+ {rest} weitere</li>
        )}
      </ul>
      <Body color={style.muted}>
        Sobald sie vorbei sind, zählen sie hier automatisch mit.
      </Body>
    </>
  )
}
