import { Play } from 'lucide-react'
import { Link } from 'react-router-dom'

interface WrappedBannerProps {
  year: number
}

/** Entry point to the year's ConcertHub Wrapped story, shown above the tiles. */
export const WrappedBanner = ({ year }: WrappedBannerProps) => (
  <Link
    to={`/wrapped/${year}`}
    className="flex items-center no-underline"
    style={{
      gap: 16,
      padding: 20,
      marginBottom: 16,
      borderRadius: 20,
      background: 'var(--accent)',
      color: '#05060f'
    }}
  >
    <div className="flex flex-col flex-1 min-w-0" style={{ gap: 6 }}>
      <span
        className="font-bold uppercase"
        style={{ fontSize: 12, letterSpacing: '0.12em' }}
      >
        ConcertHub Wrapped
      </span>
      <span
        className="font-extrabold leading-none"
        style={{ fontSize: 26, letterSpacing: -0.8 }}
      >
        Dein {year}
      </span>
      <span className="font-medium" style={{ fontSize: 14 }}>
        Dein Konzertjahr als Story, in etwa einer Minute
      </span>
    </div>
    <span
      aria-hidden="true"
      className="flex items-center justify-center flex-shrink-0"
      style={{
        width: 52,
        height: 52,
        borderRadius: 999,
        background: '#05060f',
        color: 'var(--accent)'
      }}
    >
      <Play size={22} fill="currentColor" />
    </span>
  </Link>
)
