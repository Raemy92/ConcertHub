import { useMemo, useState } from 'react'

import { useWrappedShare } from '@/features/wrapped-share'
import { WrappedData } from '@/shared/lib/year-stats'

import { StoryPlayer, StorySlide } from './player/story-player.ui'
import { useFontStylesheet } from './player/use-font-stylesheet'
import { buildSequence } from './slides/catalogue'
import { SummaryActions } from './slides/types'
import { themeForYear } from './themes'

interface WrappedStoryProps {
  data: WrappedData
  year: number
  viewerName: string
  onClose: () => void
  onOpenStats: () => void
}

/** The ConcertHub Wrapped story for one viewer and year, in that year's theme. */
export const WrappedStory = ({
  data,
  year,
  viewerName,
  onClose,
  onOpenStats
}: WrappedStoryProps) => {
  const theme = themeForYear(year)
  useFontStylesheet(theme.fontHref)

  const [index, setIndex] = useState(0)
  const sequence = useMemo(() => buildSequence(data), [data])

  const summaryStyle = theme.slides.summary ?? theme.base
  const share = useWrappedShare({
    data,
    year,
    displayName: viewerName,
    fonts: theme.fonts,
    background: summaryStyle.background,
    foreground: summaryStyle.foreground,
    pass: theme.pass
  })

  const actions: SummaryActions = {
    onShare: () => void share.share(),
    shareState: share.state,
    shareMessage: share.message,
    onRestart: () => setIndex(0),
    onOpenStats
  }

  const slides: StorySlide[] = sequence.map((def) => {
    const base = theme.slides[def.id] ?? theme.base
    const style = {
      ...base,
      background: def.background?.(data) ?? base.background
    }
    const Component = theme.overrides?.[def.id] ?? def.Component
    return {
      key: def.id,
      label: def.label,
      durationMs: def.durationMs,
      backdrop: def.Backdrop ? <def.Backdrop pass={theme.pass} /> : undefined,
      style,
      content: (
        <Component
          data={data}
          year={year}
          viewerName={viewerName}
          style={style}
          pass={theme.pass}
          actions={actions}
        />
      )
    }
  })

  return (
    <StoryPlayer
      slides={slides}
      index={index}
      onIndexChange={setIndex}
      onClose={onClose}
      title={`Wrapped ${year}`}
      fonts={theme.fonts}
    />
  )
}
