import { deltaLine, formatDayMonth, rankLine } from '@/shared/lib/year-stats'

import { Body, Box, Display, Eyebrow, Kicker, Pill } from './parts.ui'
import { SlideProps } from './types'

const EQUALIZER = [30, 55, 80, 42, 66, 90, 48, 72, 36, 84, 58, 40, 70, 28]

export const IntroSlide = ({ year, style }: SlideProps) => (
  <>
    <Eyebrow color={style.accent}>ConcertHub Wrapped</Eyebrow>
    <Display size="lg" color={style.accent}>
      {year}
    </Display>
    <Kicker style={{ fontSize: 'clamp(24px, 7.5vw, 30px)', lineHeight: 1.15 }}>
      Dein Konzertjahr.
      <br />
      Laut, verschwitzt, gemeinsam.
    </Kicker>
    <div
      aria-hidden="true"
      style={{
        display: 'flex',
        alignItems: 'flex-end',
        gap: 6,
        height: 90,
        marginTop: 12
      }}
    >
      {EQUALIZER.map((h, i) => (
        <div
          key={i}
          className="wrapped-eq"
          style={{
            flex: 1,
            height: h,
            borderRadius: 3,
            background: style.accent,
            opacity: i % 3 === 0 ? 1 : 0.55,
            animationDelay: `${(i % 5) * 0.15}s`
          }}
        />
      ))}
    </div>
    <Body color={style.muted}>
      Wischen für die nächste Folie, Tippen pausiert.
    </Body>
  </>
)

export const ConcertsSlide = ({ data, year, style }: SlideProps) => {
  const delta = deltaLine(data.previousYearDelta, year)
  const rank = data.groupRank
  const rankText = rankLine(rank)
  return (
    <>
      <Kicker>Du warst dieses Jahr an</Kicker>
      <Display size="xl">{data.total}</Display>
      <Kicker style={{ fontSize: 'clamp(26px, 8vw, 34px)' }}>
        {data.total === 1 ? 'Konzert.' : 'Konzerten.'}
      </Kicker>
      {(delta || (rank && rank.of >= 2)) && (
        <div
          style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 14 }}
        >
          {delta && (
            <Pill background={style.foreground} color={style.background}>
              {delta}
            </Pill>
          )}
          {rank && rank.of >= 2 && (
            <Pill outlined>
              Platz {rank.rank} von {rank.of}
            </Pill>
          )}
        </div>
      )}
      {rankText && <Body style={{ fontSize: 18 }}>{rankText}</Body>}
    </>
  )
}

export const RookieSlide = ({ data, style }: SlideProps) => {
  const concert = data.firstAndLast.first
  return (
    <>
      <Kicker>Dein Konzertjahr in einer Zahl</Kicker>
      <Display size="xl">1</Display>
      <Kicker style={{ fontSize: 'clamp(24px, 7.5vw, 30px)' }}>
        Konzert. Da geht noch was, oder?
      </Kicker>
      {concert && (
        <Box background={style.surface} style={{ marginTop: 14 }}>
          <span style={{ fontSize: 19, fontWeight: 800 }}>{concert.band}</span>
          <span style={{ fontSize: 15, fontWeight: 500 }}>
            {concert.location}, {formatDayMonth(concert.date)}
          </span>
        </Box>
      )}
      <Body color={style.muted}>Nächstes Jahr wird lauter. Versprochen?</Body>
    </>
  )
}
