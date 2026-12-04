import './story-player.css'

import { ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react'
import {
  CSSProperties,
  PointerEvent,
  ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState
} from 'react'

import type { SlideStyle } from '../themes/types'

export interface StorySlide {
  key: string
  /** Accessible slide name. */
  label: string
  style: SlideStyle
  content: ReactNode
  /** Overrides the player's default duration for this slide. */
  durationMs?: number
  /** Decorative full-screen layer behind the content (e.g. confetti). */
  backdrop?: ReactNode
}

interface StoryPlayerProps {
  slides: StorySlide[]
  index: number
  onIndexChange: (index: number) => void
  onClose: () => void
  /** Shown in the header, e.g. "Wrapped 2026". */
  title: string
  fonts: { display: string; body: string }
  defaultDurationMs?: number
}

export const DEFAULT_SLIDE_DURATION_MS = 8000

/** Minimum horizontal travel (px) for a pointer gesture to count as swipe. */
const SWIPE_MIN_PX = 40

const isInteractive = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement &&
  target.closest('button, a, input, select, textarea') !== null

/**
 * Story player: segmented progress with auto-advance, tap anywhere to pause /
 * resume, swipe left/right (touch and mouse drag) to navigate, chevron
 * buttons on fine pointers, keyboard (←/→ navigate, Space pause, Esc close).
 * The progress segment is a CSS animation whose `animationend` advances, so
 * pause (`animation-play-state`) can never drift from the timer.
 */
export const StoryPlayer = ({
  slides,
  index,
  onIndexChange,
  onClose,
  title,
  fonts,
  defaultDurationMs = DEFAULT_SLIDE_DURATION_MS
}: StoryPlayerProps) => {
  const [paused, setPaused] = useState(false)
  const [hidden, setHidden] = useState(
    () => typeof document !== 'undefined' && document.hidden
  )
  const [restartKey, setRestartKey] = useState(0)
  const gestureStart = useRef<{ x: number; y: number } | null>(null)
  const suppressClick = useRef(false)
  const rootRef = useRef<HTMLDivElement>(null)

  const count = slides.length
  const current = Math.min(Math.max(index, 0), count - 1)
  const slide = slides[current]
  const isLast = current === count - 1
  const effectivePaused = paused || hidden
  const durationMs = slide.durationMs ?? defaultDurationMs

  const advance = useCallback(() => {
    if (current < count - 1) onIndexChange(current + 1)
  }, [current, count, onIndexChange])

  /** User-initiated navigation resumes playback on the target slide. */
  const next = useCallback(() => {
    setPaused(false)
    advance()
  }, [advance])

  const prev = useCallback(() => {
    setPaused(false)
    if (current > 0) onIndexChange(current - 1)
    else setRestartKey((k) => k + 1)
  }, [current, onIndexChange])

  const togglePause = useCallback(() => setPaused((p) => !p), [])

  useEffect(() => {
    rootRef.current?.focus()
  }, [])

  useEffect(() => {
    const onVisibility = () => setHidden(document.hidden)
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        next()
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        prev()
      } else if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      } else if (e.key === ' ' && !isInteractive(e.target)) {
        e.preventDefault()
        togglePause()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [next, prev, onClose, togglePause])

  const onPointerDown = (e: PointerEvent) => {
    // A swipe on touch often fires no click; reset so the next tap counts.
    suppressClick.current = false
    gestureStart.current = { x: e.clientX, y: e.clientY }
  }

  const onPointerUp = (e: PointerEvent) => {
    const start = gestureStart.current
    gestureStart.current = null
    if (!start) return
    const dx = e.clientX - start.x
    const dy = e.clientY - start.y
    if (Math.abs(dx) >= SWIPE_MIN_PX && Math.abs(dx) > Math.abs(dy)) {
      suppressClick.current = true
      if (dx < 0) next()
      else prev()
    }
  }

  const onSurfaceClick = () => {
    if (suppressClick.current) {
      suppressClick.current = false
      return
    }
    togglePause()
  }

  const { background, foreground } = slide.style
  const track = `color-mix(in srgb, ${foreground} 30%, transparent)`
  const slideKey = `${current}-${restartKey}`

  const iconButton: CSSProperties = {
    width: 44,
    height: 44,
    border: 0,
    background: 'transparent',
    color: 'inherit'
  }

  return (
    <div
      ref={rootRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex justify-center outline-none"
      style={{ background: '#000' }}
    >
      <div
        className="relative w-full overflow-hidden select-none"
        style={
          {
            maxWidth: 480,
            height: '100dvh',
            background,
            color: foreground,
            fontFamily: fonts.body,
            transition: 'background 0.4s ease, color 0.4s ease',
            '--wrapped-display': fonts.display
          } as CSSProperties
        }
      >
        {slide.backdrop && (
          <div
            key={`backdrop-${slideKey}`}
            aria-hidden="true"
            className="absolute inset-0 z-0 overflow-hidden pointer-events-none"
          >
            {slide.backdrop}
          </div>
        )}

        <section
          key={slideKey}
          aria-live="polite"
          aria-roledescription="Folie"
          aria-label={`Folie ${current + 1} von ${count}: ${slide.label}`}
          className="wrapped-slide absolute inset-0 z-20 flex flex-col justify-center pointer-events-none"
          style={{
            gap: 12,
            // Overflowing content on tiny screens is clipped at the bottom,
            // never at the top; plain `center` applies where unsupported.
            justifyContent: 'safe center',
            padding:
              'calc(env(safe-area-inset-top) + 92px) 28px calc(env(safe-area-inset-bottom) + 36px)'
          }}
        >
          {slide.content}
        </section>

        {/* Gesture surface: tap = pause/resume, swipe = navigate. The header
            pause button and the chevrons are the accessible equivalents. */}
        <div
          aria-hidden="true"
          data-testid="story-surface"
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={() => (gestureStart.current = null)}
          onClick={onSurfaceClick}
          onContextMenu={(e) => e.preventDefault()}
          className="absolute inset-0 z-10 cursor-pointer"
          style={{ touchAction: 'pan-y' }}
        />

        {paused && (
          <div
            aria-hidden="true"
            data-testid="story-paused-indicator"
            className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none"
          >
            <span
              className="flex items-center justify-center"
              style={{
                width: 84,
                height: 84,
                borderRadius: 999,
                background: 'rgba(5,6,15,0.55)',
                color: '#fff',
                backdropFilter: 'blur(6px)',
                WebkitBackdropFilter: 'blur(6px)'
              }}
            >
              <Play size={36} fill="currentColor" />
            </span>
          </div>
        )}

        <button
          type="button"
          aria-label="Vorherige Folie"
          onClick={prev}
          className="wrapped-nav absolute z-30 items-center justify-center cursor-pointer"
          style={{ ...iconButton, left: 4, top: '50%' }}
        >
          <ChevronLeft size={28} />
        </button>
        <button
          type="button"
          aria-label="Nächste Folie"
          onClick={next}
          className="wrapped-nav absolute z-30 items-center justify-center cursor-pointer"
          style={{ ...iconButton, right: 4, top: '50%' }}
        >
          <ChevronRight size={28} />
        </button>

        <header
          className="absolute left-0 right-0 top-0 z-30 flex flex-col"
          style={{
            gap: 6,
            padding: 'calc(env(safe-area-inset-top) + 12px) 12px 0'
          }}
        >
          <div className="flex" style={{ gap: 4 }} aria-hidden="true">
            {slides.map((s, k) => (
              <div
                key={s.key}
                className="flex-1 overflow-hidden"
                style={{ height: 3, borderRadius: 2, background: track }}
              >
                {k === current ? (
                  <div
                    key={slideKey}
                    data-testid="story-progress-active"
                    onAnimationEnd={() => {
                      if (!isLast) advance()
                    }}
                    style={{
                      height: '100%',
                      background: foreground,
                      animation: `wrapped-progress ${durationMs}ms linear forwards`,
                      animationPlayState: effectivePaused ? 'paused' : 'running'
                    }}
                  />
                ) : (
                  <div
                    style={{
                      height: '100%',
                      width: k < current ? '100%' : '0%',
                      background: foreground
                    }}
                  />
                )}
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between">
            <span
              style={{
                fontSize: 13,
                fontWeight: 700,
                letterSpacing: '0.08em',
                textTransform: 'uppercase'
              }}
            >
              {title}
            </span>
            <div className="flex">
              <button
                type="button"
                onClick={togglePause}
                aria-label={paused ? 'Abspielen' : 'Pausieren'}
                aria-pressed={paused}
                className="flex items-center justify-center cursor-pointer"
                style={iconButton}
              >
                {paused ? (
                  <Play size={20} fill="currentColor" />
                ) : (
                  <Pause size={20} fill="currentColor" />
                )}
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Schliessen"
                className="flex items-center justify-center cursor-pointer"
                style={iconButton}
              >
                <X size={22} />
              </button>
            </div>
          </div>
        </header>
      </div>
    </div>
  )
}
