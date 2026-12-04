import { CSSProperties } from 'react'

import { confettiPieces } from '@/features/wrapped-share'

import { SlideProps } from './types'

const PIECES = confettiPieces(30)

/**
 * Full-screen confetti behind the summary slide. Pieces are laid out in %
 * so they cover any screen; with motion allowed they fall and sway
 * (transform-only CSS animations → GPU-composited, cheap), with reduced
 * motion they stay where they are.
 */
export const ConfettiBackdrop = ({ pass }: Pick<SlideProps, 'pass'>) => (
  <>
    {PIECES.map((p, i) => (
      <div
        key={i}
        className="wrapped-confetti"
        style={
          {
            left: `${p.x}%`,
            top: `${p.y}%`,
            '--confetti-duration': `${p.duration}s`,
            '--confetti-delay': `${-p.phase * p.duration}s`,
            '--confetti-sway': `${p.sway}px`
          } as CSSProperties
        }
      >
        <div
          className="wrapped-confetti-piece"
          style={{
            width: p.width,
            height: p.height,
            borderRadius: p.round ? '50%' : 2,
            background: pass.confetti[p.color % pass.confetti.length],
            transform: `rotate(${p.rotation}deg)`
          }}
        />
      </div>
    ))}
  </>
)
