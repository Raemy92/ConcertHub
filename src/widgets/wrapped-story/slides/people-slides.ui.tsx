import { Car } from 'lucide-react'

import {
  firstName,
  formatDayMonth,
  PERSONA_LABELS,
  plural
} from '@/shared/lib/year-stats'
import { Avatar } from '@/shared/ui'

import { Body, Display, Eyebrow, Kicker } from './parts.ui'
import { SlideProps } from './types'

const MAX_STACK = 7

export const BuddiesSlide = ({ data, style }: SlideProps) => (
  <>
    <Kicker>Mit ihnen warst du am meisten unterwegs</Kicker>
    <Display size="sm" wrap style={{ lineHeight: 1.05 }}>
      Deine Konzert-Buddies
    </Display>
    <ol
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        margin: '14px 0 0',
        padding: 0,
        listStyle: 'none'
      }}
    >
      {data.topBuddies.map((buddy, i) => (
        <li
          key={buddy.uid}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            padding: 14,
            borderRadius: 16,
            background: style.surface
          }}
        >
          <span
            className="wrapped-display"
            style={{ fontSize: 28, width: 30, flexShrink: 0 }}
          >
            {i + 1}
          </span>
          <Avatar name={buddy.displayName || '?'} size={48} />
          <span
            style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}
          >
            <span
              style={{
                fontSize: 18,
                fontWeight: 700,
                overflowWrap: 'anywhere'
              }}
            >
              {firstName(buddy.displayName)}
            </span>
            <span style={{ fontSize: 14, fontWeight: 500 }}>
              {buddy.count === 1
                ? '1 gemeinsames Konzert'
                : `${buddy.count} gemeinsame Konzerte`}
            </span>
          </span>
        </li>
      ))}
    </ol>
  </>
)

export const CarpoolSlide = ({ data, style }: SlideProps) => {
  const { drove, rode, seatsOffered } = data.carpool
  if (drove === 0) {
    return (
      <>
        <Kicker>Chauffiert wurdest du</Kicker>
        <Display size="lg" color={style.accent}>
          {rode}×
        </Display>
        <Body color={style.muted}>Danke an alle, die gefahren sind.</Body>
      </>
    )
  }
  return (
    <>
      <Kicker>Am Steuer sassest du</Kicker>
      <Display size="lg" color={style.accent}>
        {drove}×
      </Display>
      <Body color={style.muted}>
        {plural(seatsOffered, 'Platz', 'Plätze')} angeboten
        {rode > 0 ? `, ${rode}× selbst mitgefahren.` : '.'}
      </Body>
      {data.persona.id === 'driver' && (
        <div
          style={{
            marginTop: 20,
            padding: 18,
            borderRadius: 18,
            border: `2px solid ${style.accent}`,
            display: 'flex',
            alignItems: 'center',
            gap: 14
          }}
        >
          <Car size={36} color={style.accent} aria-hidden="true" />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Eyebrow color={style.accent} style={{ fontSize: 13 }}>
              Titel verliehen
            </Eyebrow>
            <span style={{ fontSize: 20, fontWeight: 700 }}>
              {PERSONA_LABELS.driver}
            </span>
          </div>
        </div>
      )}
    </>
  )
}

export const ConcertOfTheYearSlide = ({ data, style }: SlideProps) => {
  const highlight = data.concertOfTheYear
  if (!highlight) return null
  const { concert, participantCount, participants } = highlight
  const shown = participants.slice(0, MAX_STACK)
  const rest = participantCount - shown.length
  return (
    <>
      <Eyebrow color={style.accent}>Konzert des Jahres</Eyebrow>
      <Display size="sm" wrap>
        {concert.band}
      </Display>
      <Body>
        {concert.location}, {formatDayMonth(concert.date)}
      </Body>
      <Kicker style={{ marginTop: 8 }}>
        {participantCount} von euch waren dabei. Rekord.
      </Kicker>
      <div
        aria-hidden="true"
        style={{ display: 'flex', marginTop: 16, paddingLeft: 4 }}
      >
        {shown.map((p) => (
          <span
            key={p.uid}
            style={{
              marginLeft: -10,
              borderRadius: 999,
              border: `3px solid ${style.background}`
            }}
          >
            <Avatar name={p.displayName || '?'} size={44} />
          </span>
        ))}
        {rest > 0 && (
          <span
            style={{
              marginLeft: -10,
              width: 50,
              height: 50,
              borderRadius: 999,
              border: `3px solid ${style.background}`,
              background: style.foreground,
              color: style.background,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 14,
              fontWeight: 700
            }}
          >
            +{rest}
          </span>
        )}
      </div>
    </>
  )
}
