import { CSSProperties, ReactNode } from 'react'

import { FitText } from './fit-text.ui'

/** Responsive maximum, the px fallback and the smallest allowed size. */
const DISPLAY_SIZES = {
  xl: { css: 'clamp(96px, 40vw, 180px)', max: 180, min: 48 },
  lg: { css: 'clamp(72px, 28vw, 120px)', max: 120, min: 40 },
  md: { css: 'clamp(34px, 11vw, 48px)', max: 48, min: 22 },
  sm: { css: 'clamp(26px, 8vw, 36px)', max: 36, min: 18 }
} as const

interface TextProps {
  children: ReactNode
  color?: string
  style?: CSSProperties
}

/**
 * Big display text in the theme's display font. Key figures (default) stay
 * on one line and shrink to fit; with `wrap` the text may break between
 * words (band / venue names) but never inside a word.
 */
export const Display = ({
  children,
  size = 'lg',
  color,
  wrap = false,
  style
}: TextProps & { size?: keyof typeof DISPLAY_SIZES; wrap?: boolean }) => {
  const s = DISPLAY_SIZES[size]
  return (
    <FitText
      className="wrapped-display"
      mode={wrap ? 'words' : 'line'}
      minSize={s.min}
      maxSizeFallback={s.max}
      style={{ fontSize: s.css, color, ...style }}
    >
      {children}
    </FitText>
  )
}

/** Bold lead-in line above or below a big number. */
export const Kicker = ({ children, color, style }: TextProps) => (
  <p
    style={{
      margin: 0,
      fontSize: 'clamp(19px, 5.6vw, 24px)',
      fontWeight: 700,
      lineHeight: 1.2,
      color,
      ...style
    }}
  >
    {children}
  </p>
)

/** Small upper-case label. */
export const Eyebrow = ({ children, color, style }: TextProps) => (
  <p
    style={{
      margin: 0,
      fontSize: 14,
      fontWeight: 700,
      letterSpacing: '0.12em',
      textTransform: 'uppercase',
      color,
      ...style
    }}
  >
    {children}
  </p>
)

/** Regular supporting copy. */
export const Body = ({ children, color, style }: TextProps) => (
  <p
    style={{
      margin: 0,
      fontSize: 17,
      fontWeight: 600,
      lineHeight: 1.35,
      color,
      ...style
    }}
  >
    {children}
  </p>
)

/** Rounded pill. */
export const Pill = ({
  children,
  background,
  color,
  outlined
}: {
  children: ReactNode
  background?: string
  color?: string
  outlined?: boolean
}) => (
  <span
    style={{
      display: 'inline-block',
      fontSize: 15,
      fontWeight: 600,
      padding: outlined ? '6px 12px' : '8px 14px',
      borderRadius: 999,
      background: outlined ? 'transparent' : background,
      color,
      border: outlined ? '2px solid currentColor' : undefined
    }}
  >
    {children}
  </span>
)

/** Rounded box for secondary facts. */
export const Box = ({
  children,
  background,
  style
}: {
  children: ReactNode
  background: string
  style?: CSSProperties
}) => (
  <div
    style={{
      padding: 16,
      borderRadius: 16,
      background,
      display: 'flex',
      flexDirection: 'column',
      gap: 4,
      ...style
    }}
  >
    {children}
  </div>
)
