import { WrappedTheme } from './types'

/**
 * Neutral theme in the app's own look, for years without a dedicated theme.
 * Uses the app font (General Sans), so nothing extra has to load.
 */
export const fallbackTheme: WrappedTheme = {
  id: 'fallback',
  fonts: {
    display: "'General Sans', system-ui, sans-serif",
    body: "'General Sans', system-ui, sans-serif"
  },
  base: {
    background: '#05060f',
    foreground: '#ffffff',
    accent: '#7cffb2',
    muted: 'rgba(255,255,255,0.8)',
    surface: 'rgba(255,255,255,0.1)'
  },
  pass: {
    card: '#7cffb2',
    onCard: '#05060f',
    lanyard: '#4fc3f7',
    lanyardAlt: '#90caf9',
    clip: '#c0c9d4',
    clipBorder: '#8a93a0',
    stickerA: '#ff5577',
    onStickerA: '#05060f',
    stickerB: '#c77dff',
    onStickerB: '#05060f',
    paper: '#f4f1e8',
    onPaper: '#05060f',
    confetti: ['#7cffb2', '#ff5577', '#c77dff', '#ffb020', '#6ae3ff']
  },
  slides: {}
}
