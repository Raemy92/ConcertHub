import { SlideStyle, WrappedTheme } from './types'

const INK = '#05060f'
const MINT = '#7cffb2'
const VIOLET = '#5b3df5'
const CORAL = '#ff6b6b'
const CREAM = '#f4f1e8'

const onDark = (background: string, accent: string): SlideStyle => ({
  background,
  foreground: '#ffffff',
  accent,
  muted: 'rgba(255,255,255,0.82)',
  surface: 'rgba(255,255,255,0.12)'
})

const onLight = (background: string, accent: string): SlideStyle => ({
  background,
  foreground: INK,
  accent,
  muted: 'rgba(5,6,15,0.78)',
  surface: 'rgba(5,6,15,0.08)'
})

/** Wrapped 2026 — "Neon Night": the app's mint on ink, plus violet, coral, cream. */
export const theme2026: WrappedTheme = {
  id: '2026',
  fontHref:
    'https://fonts.googleapis.com/css2?family=Unbounded:wght@500;800&family=Inter:wght@400;500;600;700;800&display=swap',
  fonts: {
    display: "'Unbounded', 'General Sans', system-ui, sans-serif",
    body: "'Inter', 'General Sans', system-ui, sans-serif"
  },
  base: onDark(INK, MINT),
  pass: {
    card: MINT,
    onCard: INK,
    lanyard: VIOLET,
    lanyardAlt: '#7a62ff',
    clip: '#c0c9d4',
    clipBorder: '#8a93a0',
    stickerA: CORAL,
    onStickerA: INK,
    stickerB: VIOLET,
    onStickerB: '#ffffff',
    paper: CREAM,
    onPaper: INK,
    confetti: [MINT, CORAL, VIOLET, CREAM, '#ffb020']
  },
  slides: {
    intro: onDark(INK, MINT),
    concerts: onLight(MINT, INK),
    bands: onDark(VIOLET, '#ffffff'),
    // background replaced by the top genre's gradient at render time
    genre: onDark(INK, '#ffffff'),
    month: onLight(CREAM, VIOLET),
    venues: onDark(INK, CORAL),
    buddies: onLight(CORAL, INK),
    carpool: onDark(INK, MINT),
    spending: onDark(VIOLET, MINT),
    planning: onLight(MINT, INK),
    'concert-of-the-year': onLight(CREAM, VIOLET),
    upcoming: onDark(INK, MINT),
    rookie: onLight(CORAL, INK),
    summary: onDark(INK, MINT)
  }
}
