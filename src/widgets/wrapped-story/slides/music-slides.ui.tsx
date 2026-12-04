import { genreLabel, plural } from '@/shared/lib/year-stats'

import { Body, Display, Kicker } from './parts.ui'
import { SlideProps } from './types'

const MAX_BAND_CHIPS = 7
const MAX_VENUE_ROWS = 4
const MONTH_LETTERS = [
  'J',
  'F',
  'M',
  'A',
  'M',
  'J',
  'J',
  'A',
  'S',
  'O',
  'N',
  'D'
]

export const BandsSlide = ({ data, style }: SlideProps) => {
  const { total, headliners, openers, names } = data.bands
  const rest = names.length - MAX_BAND_CHIPS
  return (
    <>
      <Kicker>Auf der Bühne standen</Kicker>
      <Display size="lg">{total}</Display>
      <Kicker style={{ fontSize: 'clamp(26px, 8vw, 34px)' }}>
        {total === 1 ? 'Band.' : 'Bands.'}
      </Kicker>
      <Body color={style.muted}>
        {openers > 0
          ? `${plural(headliners, 'Headliner', 'Headliner')} und ${plural(openers, 'Vorband', 'Vorbands')}, die du vielleicht nie gesucht hättest.`
          : 'Nur Headliner. Pünktlich sein ist nicht so deins?'}
      </Body>
      <ul
        aria-label="Bands"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 8,
          margin: '10px 0 0',
          padding: 0,
          listStyle: 'none'
        }}
      >
        {names.slice(0, MAX_BAND_CHIPS).map((name) => (
          <li
            key={name}
            style={{
              fontSize: 14,
              fontWeight: 600,
              padding: '7px 12px',
              borderRadius: 999,
              background: style.surface
            }}
          >
            {name}
          </li>
        ))}
        {rest > 0 && (
          <li
            style={{
              fontSize: 14,
              fontWeight: 600,
              padding: '7px 12px',
              borderRadius: 999,
              border: '1.5px solid currentColor'
            }}
          >
            + {rest} weitere
          </li>
        )}
      </ul>
    </>
  )
}

export const GenreSlide = ({ data, year, style }: SlideProps) => {
  const top = data.genreRanking[0]
  if (!top) return null
  const max = top.count
  return (
    <>
      <Kicker>Dein Sound {year}</Kicker>
      <Display size="md" wrap>
        {genreLabel(top.genre)}
      </Display>
      <Body color={style.muted} style={{ marginBottom: 14 }}>
        {top.count === data.total
          ? 'An jedem einzelnen Abend. Da weiss jemand, was gefällt.'
          : `${top.count} von ${data.total} Abenden. Da weiss jemand, was gefällt.`}
      </Body>
      {data.genreRanking.length > 1 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {data.genreRanking.map((g) => (
            <div
              key={g.genre}
              style={{ display: 'flex', flexDirection: 'column', gap: 6 }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 15,
                  fontWeight: 600
                }}
              >
                <span>{genreLabel(g.genre)}</span>
                <span>{g.count}×</span>
              </div>
              <div
                aria-hidden="true"
                style={{
                  height: 10,
                  borderRadius: 5,
                  background: style.surface
                }}
              >
                <div
                  style={{
                    height: '100%',
                    width: `${(g.count / max) * 100}%`,
                    borderRadius: 5,
                    background: style.foreground
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  )
}

export const MonthSlide = ({ data, style }: SlideProps) => {
  const best = data.bestMonth
  if (!best) return null
  const max = Math.max(...data.monthCounts, 1)
  return (
    <>
      <Kicker>Dein Monat war der</Kicker>
      <Display size="md" color={style.accent}>
        {best.label}
      </Display>
      <Body>
        {plural(best.count, 'Konzert', 'Konzerte')} in einem Monat.
        {best.count >= 3 ? ' Wie ging das eigentlich mit der Arbeit?' : ''}
      </Body>
      <div
        role="img"
        aria-label="Konzerte pro Monat"
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          gap: 6,
          height: 170,
          marginTop: 20
        }}
      >
        {data.monthCounts.map((count, i) => (
          <div
            key={i}
            style={{
              flex: 1,
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'flex-end',
              alignItems: 'center',
              gap: 6
            }}
          >
            <div
              style={{
                width: '100%',
                height: 8 + (count / max) * 130,
                borderRadius: 4,
                background: i === best.monthIndex ? style.accent : style.surface
              }}
            />
            <span style={{ fontSize: 12, fontWeight: 600, color: style.muted }}>
              {MONTH_LETTERS[i]}
            </span>
          </div>
        ))}
      </div>
    </>
  )
}

export const VenuesSlide = ({ data, style }: SlideProps) => {
  const top = data.topVenue
  if (!top) return null
  const count = data.venues.length
  const shown = data.venues.slice(0, MAX_VENUE_ROWS)
  const rest = count - shown.length
  return (
    <>
      {top.count >= 2 ? (
        <>
          <Kicker>
            {count > 1
              ? `${count} verschiedene Locations. Aber ein Stammlokal:`
              : 'Eine Location, volle Treue:'}
          </Kicker>
          <Display size="sm" color={style.accent} wrap>
            {top.name}
          </Display>
          <Body color={style.muted}>
            {top.count} Mal warst du dort. Die Security kennt dich langsam.
          </Body>
        </>
      ) : (
        <>
          <Kicker>Jedes Mal woanders:</Kicker>
          <Display size="lg" color={style.accent}>
            {count}
          </Display>
          <Body color={style.muted}>
            verschiedene Locations. Abwechslung muss sein.
          </Body>
        </>
      )}
      {count > 1 && (
        <ul
          aria-label="Locations"
          style={{
            margin: '14px 0 0',
            padding: 0,
            listStyle: 'none',
            borderTop: `1px solid ${style.surface}`
          }}
        >
          {shown.map((v) => (
            <li
              key={v.name}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: 12,
                padding: '11px 0',
                borderBottom: `1px solid ${style.surface}`,
                fontSize: 16
              }}
            >
              <span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                {v.name}
              </span>
              <span style={{ fontWeight: 700 }}>{v.count}×</span>
            </li>
          ))}
          {rest > 0 && (
            <li style={{ padding: '11px 0', fontSize: 16, color: style.muted }}>
              + {rest} weitere
            </li>
          )}
        </ul>
      )}
    </>
  )
}
