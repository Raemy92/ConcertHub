import { Share } from 'lucide-react'
import { CSSProperties, ReactNode, useRef } from 'react'

import { wrappedPass } from '@/shared/lib/year-stats'

import { FitText } from './fit-text.ui'
import { SlideProps } from './types'
import { useFitScale } from './use-fit-scale'

/** The hand-placed composition is designed on a 334 × 560 stage. */
const STAGE_W = 334
const STAGE_H = 560

const label: CSSProperties = {
  fontSize: 11,
  fontWeight: 700,
  letterSpacing: '0.1em',
  textTransform: 'uppercase'
}

/** Absolutely placed, rotated sticker that pops in after `delay` seconds. */
const Sticker = ({
  style,
  rotate,
  delay,
  children
}: {
  style: CSSProperties
  rotate: number
  delay: number
  children: ReactNode
}) => (
  <div
    style={{
      position: 'absolute',
      transform: `rotate(${rotate}deg)`,
      ...style
    }}
  >
    <div className="wrapped-pop" style={{ animationDelay: `${delay}s` }}>
      {children}
    </div>
  </div>
)

const shadow = '0 8px 18px rgba(0,0,0,0.35)'

export const SummarySlide = ({
  data,
  year,
  viewerName,
  style,
  pass: P,
  actions
}: SlideProps) => {
  const pass = wrappedPass(data, year, viewerName)
  const wrapRef = useRef<HTMLDivElement>(null)
  const scale = useFitScale(wrapRef, STAGE_W, STAGE_H)
  const busy = actions.shareState === 'busy'
  const roleSize = pass.role.length > 14 ? 24 : 30

  return (
    <div
      style={{
        flex: 1,
        minHeight: 0,
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        gap: 8
      }}
    >
      <div
        ref={wrapRef}
        style={{ position: 'relative', flex: 1, minHeight: 0 }}
      >
        <div
          role="img"
          aria-label={`Backstage-Pass ${year}: ${pass.name} ist ${pass.role}. ${pass.concerts} Konzerte${pass.genre ? `, Top-Genre ${pass.genre}` : ''}${pass.venue ? `, Stammlokal ${pass.venue.name}` : ''}${pass.spending ? `, Ticketpreise ${pass.spending}` : ''}${pass.buddy ? `, Top-Buddy ${pass.buddy}` : ''}.`}
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            width: STAGE_W,
            height: STAGE_H,
            transform: `translate(-50%, -50%) scale(${scale})`
          }}
        >
          {/* Lanyard + clip (confetti is a full-screen backdrop) */}
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: 150,
              top: 0,
              width: 34,
              height: 56,
              borderRadius: '0 0 4px 4px',
              background: `repeating-linear-gradient(180deg, ${P.lanyard} 0 10px, ${P.lanyardAlt} 10px 20px)`
            }}
          />
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: 143,
              top: 50,
              width: 48,
              height: 20,
              borderRadius: 6,
              background: P.clip,
              border: `3px solid ${P.clipBorder}`,
              boxSizing: 'border-box'
            }}
          />

          {/* The pass */}
          <div
            style={{
              position: 'absolute',
              left: 22,
              top: 64,
              width: 290,
              transform: 'rotate(-3deg)'
            }}
          >
            <div
              className="wrapped-drop"
              style={{
                background: P.card,
                color: P.onCard,
                borderRadius: 24,
                padding: '18px 22px 20px',
                boxShadow: '0 18px 40px rgba(0,0,0,0.45)',
                display: 'flex',
                flexDirection: 'column',
                gap: 10
              }}
            >
              <div
                style={{
                  alignSelf: 'center',
                  width: 46,
                  height: 9,
                  borderRadius: 5,
                  background: P.onCard,
                  opacity: 0.35
                }}
              />
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline'
                }}
              >
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 800,
                    letterSpacing: '0.14em'
                  }}
                >
                  ALL ACCESS
                </span>
                <span className="wrapped-display" style={{ fontSize: 20 }}>
                  {year}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span
                  style={{
                    width: 52,
                    height: 52,
                    flexShrink: 0,
                    borderRadius: '50%',
                    background: P.onCard,
                    color: P.card,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 800,
                    fontSize: 18
                  }}
                >
                  {pass.initials}
                </span>
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 2,
                    minWidth: 0
                  }}
                >
                  <span style={label}>Backstage-Pass</span>
                  <FitText
                    minSize={14}
                    maxSizeFallback={20}
                    style={{ fontSize: 20, fontWeight: 800 }}
                  >
                    {pass.name}
                  </FitText>
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span style={label}>Rolle</span>
                <FitText
                  className="wrapped-display"
                  mode="words"
                  minSize={16}
                  maxSizeFallback={roleSize}
                  style={{ fontSize: roleSize, lineHeight: 1.02 }}
                >
                  {pass.role}
                </FitText>
                <span style={{ fontSize: 14, fontWeight: 600 }}>
                  {pass.tagline}
                </span>
              </div>
              {pass.chips.length > 0 && (
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {pass.chips.map((chip) => (
                    <span
                      key={chip}
                      style={{
                        fontSize: 13,
                        fontWeight: 700,
                        padding: '5px 10px',
                        borderRadius: 999,
                        background: `color-mix(in srgb, ${P.onCard} 12%, transparent)`
                      }}
                    >
                      {chip}
                    </span>
                  ))}
                </div>
              )}
              <div
                aria-hidden="true"
                style={{
                  borderTop: `2px dashed color-mix(in srgb, ${P.onCard} 35%, transparent)`,
                  margin: '2px -22px 0'
                }}
              />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div
                  aria-hidden="true"
                  style={{
                    height: 30,
                    background: `repeating-linear-gradient(90deg, ${P.onCard} 0 2px, transparent 2px 5px, ${P.onCard} 5px 9px, transparent 9px 11px, ${P.onCard} 11px 12px, transparent 12px 15px)`
                  }}
                />
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    letterSpacing: '0.2em'
                  }}
                >
                  {pass.code}
                </span>
              </div>
            </div>
          </div>

          {/* Stickers */}
          <Sticker style={{ right: -4, top: 40 }} rotate={12} delay={0.7}>
            <div
              style={{
                width: 100,
                height: 100,
                borderRadius: '50%',
                background: P.stickerA,
                color: P.onStickerA,
                boxShadow: shadow,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <span
                className="wrapped-display"
                style={{ fontSize: pass.concerts >= 100 ? 30 : 38 }}
              >
                {pass.concerts}
              </span>
              <span style={{ fontSize: 13, fontWeight: 800 }}>
                {pass.concerts === 1 ? 'Konzert' : 'Konzerte'}
              </span>
            </div>
          </Sticker>

          {pass.genre && (
            <Sticker style={{ left: -6, top: 400 }} rotate={-7} delay={0.85}>
              <div
                style={{
                  maxWidth: 200,
                  background: P.stickerB,
                  color: P.onStickerB,
                  borderRadius: 14,
                  padding: '10px 16px',
                  boxShadow: shadow,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 2
                }}
              >
                <span style={label}>Top-Genre</span>
                <FitText
                  className="wrapped-display"
                  mode="words"
                  minSize={13}
                  maxSizeFallback={20}
                  style={{ fontSize: 20 }}
                >
                  {pass.genre}
                </FitText>
              </div>
            </Sticker>
          )}

          {pass.venue && (
            <Sticker style={{ right: 0, top: 420 }} rotate={5} delay={1}>
              <div
                style={{
                  width: 168,
                  boxSizing: 'border-box',
                  background: P.paper,
                  color: P.onPaper,
                  borderRadius: 10,
                  borderLeft: `4px dashed ${P.onPaper}`,
                  padding: '12px 14px 12px 18px',
                  boxShadow: shadow,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 2
                }}
              >
                <span style={label}>Stammlokal</span>
                <FitText
                  mode="words"
                  minSize={12}
                  maxSizeFallback={17}
                  style={{ fontSize: 17, fontWeight: 800, lineHeight: 1.15 }}
                >
                  {pass.venue.name}
                </FitText>
                <span style={{ fontSize: 12, fontWeight: 600 }}>
                  {pass.venue.count}× dort
                </span>
              </div>
            </Sticker>
          )}

          {pass.spending && (
            <Sticker style={{ left: 14, top: 462 }} rotate={-14} delay={1.15}>
              <div
                style={{
                  width: 96,
                  height: 96,
                  boxSizing: 'border-box',
                  borderRadius: '50%',
                  border: `3px dashed ${P.stickerA}`,
                  color: P.stickerA,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textAlign: 'center'
                }}
              >
                <span
                  style={{
                    fontSize: pass.spending.length > 8 ? 15 : 20,
                    fontWeight: 800
                  }}
                >
                  {pass.spending}
                </span>
                <span
                  style={{ ...label, fontSize: 9, letterSpacing: '0.08em' }}
                >
                  Ticketpreise
                </span>
              </div>
            </Sticker>
          )}

          {pass.buddy && (
            <Sticker style={{ left: 128, top: 500 }} rotate={-3} delay={1.3}>
              <div
                style={{
                  maxWidth: 190,
                  border: `2px solid ${P.card}`,
                  color: P.card,
                  background: style.background,
                  borderRadius: 999,
                  padding: '8px 14px',
                  fontSize: 14,
                  fontWeight: 700,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis'
                }}
              >
                Top-Buddy: {pass.buddy}
              </div>
            </Sticker>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10 }}>
        <button
          type="button"
          onClick={actions.onShare}
          disabled={busy}
          className="pointer-events-auto cursor-pointer"
          style={{
            flex: 1,
            minHeight: 50,
            borderRadius: 14,
            border: 0,
            background: P.card,
            color: P.onCard,
            font: 'inherit',
            fontSize: 16,
            fontWeight: 800,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            opacity: busy ? 0.7 : 1
          }}
        >
          <Share size={18} aria-hidden="true" />
          {busy ? 'Bild wird erstellt…' : 'Pass teilen'}
        </button>
        <button
          type="button"
          onClick={actions.onOpenStats}
          className="pointer-events-auto cursor-pointer"
          style={{
            flex: 1,
            minHeight: 50,
            borderRadius: 14,
            border: `1.5px solid ${style.muted}`,
            background: 'transparent',
            color: style.foreground,
            font: 'inherit',
            fontSize: 16,
            fontWeight: 700
          }}
        >
          Zur Statistik
        </button>
      </div>
      <p
        role="status"
        style={{
          margin: 0,
          minHeight: 18,
          fontSize: 14,
          textAlign: 'center',
          color: style.muted
        }}
      >
        {actions.shareMessage ?? ''}
      </p>
      <button
        type="button"
        onClick={actions.onRestart}
        className="pointer-events-auto cursor-pointer"
        style={{
          alignSelf: 'center',
          minHeight: 44,
          padding: '0 16px',
          border: 0,
          background: 'transparent',
          color: style.muted,
          font: 'inherit',
          fontSize: 15,
          fontWeight: 600
        }}
      >
        Nochmal ansehen
      </button>
    </div>
  )
}
