import { WrappedData, wrappedPass } from '@/shared/lib/year-stats'

import { confettiPieces } from './confetti'
import { FittedText, fitText } from './text-fit'

/** Colours of the summary "Backstage-Pass" and its stickers (per theme). */
export interface PassPalette {
  card: string
  onCard: string
  lanyard: string
  lanyardAlt: string
  clip: string
  clipBorder: string
  /** Round "Konzerte" sticker and the price stamp. */
  stickerA: string
  onStickerA: string
  /** Genre label sticker. */
  stickerB: string
  onStickerB: string
  /** Ticket-stub sticker (Stammlokal). */
  paper: string
  onPaper: string
  confetti: string[]
}

export interface ShareImageInput {
  data: WrappedData
  year: number
  displayName: string
  background: string
  foreground: string
  pass: PassPalette
  fonts: { display: string; body: string }
}

/** Phone-screen proportions (9:19.5), not 9:16. */
export const SHARE_IMAGE_SIZE = { width: 1080, height: 2340 } as const

/** The share image is drawn in the design's 390 × 845 coordinate space. */
const W = 390
const H = 845
const SCALE = SHARE_IMAGE_SIZE.width / W

/** Same evenly spread confetti as the slide, frozen over the whole image. */
const CONFETTI = confettiPieces(30)

const EQUALIZER = [12, 22, 30, 16, 26, 10, 20]

type Ctx = CanvasRenderingContext2D & { letterSpacing?: string }

const rad = (deg: number) => (deg * Math.PI) / 180

const roundRect = (
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) => {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

/** Runs `draw` rotated by `deg` around the centre of the given box. */
const rotated = (
  ctx: Ctx,
  box: { x: number; y: number; w: number; h: number },
  deg: number,
  draw: () => void
) => {
  ctx.save()
  ctx.translate(box.x + box.w / 2, box.y + box.h / 2)
  ctx.rotate(rad(deg))
  ctx.translate(-box.w / 2, -box.h / 2)
  draw()
  ctx.restore()
}

const withShadow = (ctx: Ctx, draw: () => void) => {
  ctx.save()
  ctx.shadowColor = 'rgba(0,0,0,0.45)'
  ctx.shadowBlur = 18 * SCALE
  ctx.shadowOffsetY = 8 * SCALE
  draw()
  ctx.restore()
}

const loadFonts = async (fonts: ShareImageInput['fonts']) => {
  if (typeof document === 'undefined' || !document.fonts) return
  try {
    await Promise.all([
      document.fonts.load(`800 30px ${fonts.display}`),
      document.fonts.load(`600 14px ${fonts.body}`),
      document.fonts.load(`700 14px ${fonts.body}`),
      document.fonts.load(`800 14px ${fonts.body}`)
    ])
  } catch {
    // Font unavailable (offline, blocked): the system fallback is fine.
  }
}

/**
 * Draws the Wrapped "Backstage-Pass" summary as a 1080×2340 PNG with the
 * Canvas 2D API. Long texts wrap and shrink (`fitText`) instead of being cut.
 */
export const renderWrappedShareImage = async ({
  data,
  year,
  displayName,
  background,
  foreground,
  pass: P,
  fonts
}: ShareImageInput): Promise<Blob> => {
  await loadFonts(fonts)

  const canvas = document.createElement('canvas')
  canvas.width = SHARE_IMAGE_SIZE.width
  canvas.height = SHARE_IMAGE_SIZE.height
  const ctx = canvas.getContext('2d') as Ctx | null
  if (!ctx) throw new Error('Canvas 2D is not available')
  ctx.scale(SCALE, SCALE)
  ctx.textBaseline = 'alphabetic'

  const pass = wrappedPass(data, year, displayName)
  const display = (size: number) => `800 ${size}px ${fonts.display}`
  const body = (weight: number, size: number) =>
    `${weight} ${size}px ${fonts.body}`
  const spacing = (px: number) => {
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${px}px`
  }
  const text = (
    value: string,
    x: number,
    y: number,
    font: string,
    color: string,
    align: CanvasTextAlign = 'left'
  ) => {
    ctx.font = font
    ctx.fillStyle = color
    ctx.textAlign = align
    ctx.fillText(value, x, y)
  }
  const fit = (
    value: string,
    font: (size: number) => string,
    maxWidth: number,
    maxLines: number,
    maxSize: number,
    minSize: number
  ): FittedText =>
    fitText(value, {
      maxWidth,
      maxLines,
      maxSize,
      minSize,
      measureAt: (size, s) => {
        ctx.font = font(size)
        return ctx.measureText(s).width
      }
    })
  const lines = (
    fitted: FittedText,
    font: (size: number) => string,
    x: number,
    firstBaseline: number,
    lineHeight: number,
    color: string,
    align: CanvasTextAlign = 'left'
  ): number => {
    fitted.lines.forEach((line, i) =>
      text(
        line,
        x,
        firstBaseline + i * fitted.size * lineHeight,
        font(fitted.size),
        color,
        align
      )
    )
    return firstBaseline + (fitted.lines.length - 1) * fitted.size * lineHeight
  }

  // Background + confetti
  ctx.fillStyle = background
  ctx.fillRect(0, 0, W, H)
  CONFETTI.forEach((p) => {
    const box = {
      x: (p.x / 100) * W,
      y: (p.y / 100) * H,
      w: p.width,
      h: p.height
    }
    rotated(ctx, box, p.rotation, () => {
      ctx.globalAlpha = 0.9
      ctx.fillStyle = P.confetti[p.color % P.confetti.length]
      roundRect(ctx, 0, 0, p.width, p.height, p.round ? p.width / 2 : 2)
      ctx.fill()
      ctx.globalAlpha = 1
    })
  })

  // Header
  spacing(2)
  text('CONCERTHUB WRAPPED', 28, 57, body(800, 13), P.card)
  spacing(0)
  text(String(year), 26, 140, display(84), P.card)
  text('Mein Konzertjahr.', 28, 180, body(700, 20), foreground)

  // Stage (same coordinates as the in-app pass)
  const SX = 28
  const SY = 200

  // Lanyard + clip
  for (let i = 0; i < 6; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? P.lanyard : P.lanyardAlt
    ctx.fillRect(SX + 150, SY + i * 10, 34, i === 5 ? 6 : 10)
  }
  roundRect(ctx, SX + 143, SY + 50, 48, 20, 6)
  ctx.fillStyle = P.clip
  ctx.fill()
  ctx.lineWidth = 3
  ctx.strokeStyle = P.clipBorder
  ctx.stroke()

  // Pass card — measure first, then draw rotated
  const PW = 290
  const PAD = 22
  const inner = PW - PAD * 2
  const nameFit = fit(pass.name, (s) => body(800, s), 160, 1, 20, 13)
  const roleFit = fit(pass.role, display, inner, 2, 30, 18)
  const taglineFit = fit(pass.tagline, (s) => body(600, s), inner, 2, 14, 12)
  const roleTop = 150
  const roleLast =
    roleTop + roleFit.size + (roleFit.lines.length - 1) * roleFit.size * 1.02
  const taglineTop = roleLast + 8 + taglineFit.size
  const taglineLast =
    taglineTop + (taglineFit.lines.length - 1) * taglineFit.size * 1.3
  const chipsTop = taglineLast + 12
  const dividerY = chipsTop + (pass.chips.length ? 26 + 12 : 0)
  const barcodeTop = dividerY + 12
  const PH = barcodeTop + 30 + 4 + 14 + 18

  const passBox = { x: SX + 22, y: SY + 64, w: PW, h: PH }
  rotated(ctx, passBox, -3, () => {
    withShadow(ctx, () => {
      roundRect(ctx, 0, 0, PW, PH, 24)
      ctx.fillStyle = P.card
      ctx.fill()
    })
    // slot
    ctx.globalAlpha = 0.35
    roundRect(ctx, PW / 2 - 23, 18, 46, 9, 5)
    ctx.fillStyle = P.onCard
    ctx.fill()
    ctx.globalAlpha = 1

    spacing(1.7)
    text('ALL ACCESS', PAD, 52, body(800, 12), P.onCard)
    spacing(0)
    text(String(year), PW - PAD, 54, display(20), P.onCard, 'right')

    // avatar + name
    ctx.beginPath()
    ctx.arc(PAD + 26, 92, 26, 0, Math.PI * 2)
    ctx.fillStyle = P.onCard
    ctx.fill()
    text(pass.initials, PAD + 26, 98, body(800, 18), P.card, 'center')
    spacing(1.2)
    text('BACKSTAGE-PASS', PAD + 64, 86, body(700, 12), P.onCard)
    spacing(0)
    lines(nameFit, (s) => body(800, s), PAD + 64, 110, 1.2, P.onCard)

    // role
    spacing(1.2)
    text('ROLLE', PAD, 142, body(700, 12), P.onCard)
    spacing(0)
    lines(roleFit, display, PAD, roleTop + roleFit.size * 0.9, 1.02, P.onCard)
    lines(taglineFit, (s) => body(600, s), PAD, taglineTop, 1.3, P.onCard)

    // chips
    let chipX = PAD
    pass.chips.forEach((chip) => {
      ctx.font = body(700, 13)
      const w = ctx.measureText(chip).width + 20
      ctx.globalAlpha = 0.12
      roundRect(ctx, chipX, chipsTop, w, 26, 13)
      ctx.fillStyle = P.onCard
      ctx.fill()
      ctx.globalAlpha = 1
      text(chip, chipX + 10, chipsTop + 18, body(700, 13), P.onCard)
      chipX += w + 6
    })

    // perforation
    ctx.save()
    ctx.globalAlpha = 0.35
    ctx.setLineDash([6, 5])
    ctx.lineWidth = 2
    ctx.strokeStyle = P.onCard
    ctx.beginPath()
    ctx.moveTo(0, dividerY)
    ctx.lineTo(PW, dividerY)
    ctx.stroke()
    ctx.restore()

    // barcode
    const pattern = [2, 3, 4, 2, 1, 3]
    ctx.fillStyle = P.onCard
    for (let x = PAD, k = 0; x < PW - PAD; k += 1) {
      const w = pattern[k % pattern.length]
      if (k % 2 === 0) ctx.fillRect(x, barcodeTop, w, 30)
      x += w
    }
    spacing(2.2)
    text(pass.code, PAD, barcodeTop + 30 + 16, body(700, 11), P.onCard)
    spacing(0)
  })

  // Sticker: concerts (round)
  rotated(ctx, { x: SX + 238, y: SY + 40, w: 100, h: 100 }, 12, () => {
    withShadow(ctx, () => {
      ctx.beginPath()
      ctx.arc(50, 50, 50, 0, Math.PI * 2)
      ctx.fillStyle = P.stickerA
      ctx.fill()
    })
    const num = fit(String(pass.concerts), display, 84, 1, 38, 24)
    text(num.lines[0], 50, 56, display(num.size), P.onStickerA, 'center')
    text(
      pass.concerts === 1 ? 'Konzert' : 'Konzerte',
      50,
      76,
      body(800, 13),
      P.onStickerA,
      'center'
    )
  })

  // Sticker: genre label
  if (pass.genre) {
    const g = fit(pass.genre, display, 190, 2, 20, 13)
    ctx.font = display(g.size)
    const textW = Math.max(...g.lines.map((l) => ctx.measureText(l).width), 70)
    const box = {
      x: SX - 6,
      y: SY + 400,
      w: textW + 32,
      h: 10 + 13 + 4 + g.lines.length * g.size * 1.05 + 10
    }
    rotated(ctx, box, -7, () => {
      withShadow(ctx, () => {
        roundRect(ctx, 0, 0, box.w, box.h, 14)
        ctx.fillStyle = P.stickerB
        ctx.fill()
      })
      spacing(1.1)
      text('TOP-GENRE', 16, 22, body(700, 11), P.onStickerB)
      spacing(0)
      lines(g, display, 16, 27 + g.size * 0.9, 1.05, P.onStickerB)
    })
  }

  // Sticker: Stammlokal ticket stub
  if (pass.venue) {
    const v = fit(pass.venue.name, (s) => body(800, s), 136, 3, 17, 12)
    const h = 12 + 13 + 4 + v.lines.length * v.size * 1.15 + 4 + 14 + 12
    const box = { x: SX + 166, y: SY + 420, w: 168, h }
    rotated(ctx, box, 5, () => {
      withShadow(ctx, () => {
        roundRect(ctx, 0, 0, box.w, box.h, 10)
        ctx.fillStyle = P.paper
        ctx.fill()
      })
      ctx.save()
      ctx.setLineDash([5, 4])
      ctx.lineWidth = 4
      ctx.strokeStyle = P.onPaper
      ctx.beginPath()
      ctx.moveTo(2, 4)
      ctx.lineTo(2, box.h - 4)
      ctx.stroke()
      ctx.restore()
      spacing(1.1)
      text('STAMMLOKAL', 18, 24, body(700, 11), P.onPaper)
      spacing(0)
      const last = lines(
        v,
        (s) => body(800, s),
        18,
        29 + v.size * 0.95,
        1.15,
        P.onPaper
      )
      text(
        `${pass.venue?.count ?? 0}× dort`,
        18,
        last + 20,
        body(600, 12),
        P.onPaper
      )
    })
  }

  // Sticker: price stamp
  if (pass.spending) {
    rotated(ctx, { x: SX + 14, y: SY + 462, w: 96, h: 96 }, -14, () => {
      ctx.save()
      ctx.setLineDash([7, 5])
      ctx.lineWidth = 3
      ctx.strokeStyle = P.stickerA
      ctx.beginPath()
      ctx.arc(48, 48, 46, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()
      const price = fit(pass.spending ?? '', (s) => body(800, s), 78, 1, 20, 11)
      text(price.lines[0], 48, 52, body(800, price.size), P.stickerA, 'center')
      spacing(0.8)
      text('TICKETPREISE', 48, 68, body(700, 9), P.stickerA, 'center')
      spacing(0)
    })
  }

  // Sticker: top buddy
  if (pass.buddy) {
    const label = `Top-Buddy: ${pass.buddy}`
    const b = fit(label, (s) => body(700, s), 170, 1, 14, 10)
    ctx.font = body(700, b.size)
    const w = ctx.measureText(b.lines[0]).width + 28
    const box = { x: SX + 128, y: SY + 500, w, h: 36 }
    rotated(ctx, box, -3, () => {
      roundRect(ctx, 0, 0, w, 36, 18)
      ctx.fillStyle = background
      ctx.fill()
      ctx.lineWidth = 2
      ctx.strokeStyle = P.card
      ctx.stroke()
      text(b.lines[0], 14, 23, body(700, b.size), P.card)
    })
  }

  // Footer: wordmark "Concert" + accent "hub" pill, equalizer
  const baseline = H - 40
  ctx.font = `700 24px 'General Sans', ${fonts.body}`
  spacing(-0.6)
  const concertW = ctx.measureText('Concert').width
  text('Concert', 28, baseline, ctx.font, foreground)
  ctx.font = `700 24px 'General Sans', ${fonts.body}`
  const hubW = ctx.measureText('hub').width + 12
  roundRect(ctx, 28 + concertW + 4, baseline - 22, hubW, 30, 6)
  ctx.fillStyle = P.card
  ctx.fill()
  text('hub', 28 + concertW + 10, baseline, ctx.font, '#0a1220')
  spacing(0)
  EQUALIZER.forEach((h, i) => {
    roundRect(ctx, W - 28 - (EQUALIZER.length - i) * 9 + 4, H - 32 - h, 5, h, 2)
    ctx.fillStyle = P.card
    ctx.fill()
  })

  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('PNG export failed'))),
      'image/png'
    )
  )
}
