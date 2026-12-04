import { CSSProperties, ReactNode } from 'react'

const DISPLAY_SIZES = {
  xl: 'clamp(96px, 40vw, 180px)',
  lg: 'clamp(72px, 28vw, 120px)',
  md: 'clamp(34px, 11vw, 48px)',
  sm: 'clamp(26px, 8vw, 36px)'
} as const

interface TextProps {
  children: ReactNode
  color?: string
  style?: CSSProperties
}

/** Big display text in the theme's display font. */
export const Display = ({
  children,
  size = 'lg',
  color,
  style
}: TextProps & { size?: keyof typeof DISPLAY_SIZES }) => (
  <p
    className="wrapped-display"
    style={{
      margin: 0,
      fontSize: DISPLAY_SIZES[size],
      color,
      overflowWrap: 'anywhere',
      hyphens: 'auto',
      ...style
    }}
  >
    {children}
  </p>
)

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
