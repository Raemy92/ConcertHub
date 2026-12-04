import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'

import type { SlideStyle } from '../themes/types'
import { StoryPlayer, StorySlide } from './story-player.ui'

const style: SlideStyle = {
  background: '#000',
  foreground: '#fff',
  accent: '#7cffb2',
  muted: '#ccc',
  surface: '#222'
}

const slides: StorySlide[] = [
  { key: 'Eins', label: 'Eins', style, content: <p>Eins</p> },
  {
    key: 'Zwei',
    label: 'Zwei',
    style,
    content: <p>Zwei</p>,
    durationMs: 10_000
  },
  { key: 'Drei', label: 'Drei', style, content: <p>Drei</p> }
]

const Harness = ({ onClose = () => {} }: { onClose?: () => void }) => {
  const [index, setIndex] = useState(0)
  return (
    <StoryPlayer
      slides={slides}
      index={index}
      onIndexChange={setIndex}
      onClose={onClose}
      title="Wrapped 2026"
      fonts={{ display: 'sans-serif', body: 'sans-serif' }}
    />
  )
}

const currentLabel = () =>
  document.querySelector('section')?.getAttribute('aria-label')

const progress = () => screen.getByTestId('story-progress-active')
const surface = () => screen.getByTestId('story-surface')
const isPaused = () => progress().style.animationPlayState === 'paused'

// jsdom lacks the unprefixed `animation` style, so React listens for the
// WebKit-prefixed event there; dispatch both to stay engine-agnostic.
const endAnimation = () => {
  const el = progress()
  fireEvent.animationEnd(el)
  if (document.querySelector('[data-testid="story-progress-active"]') === el) {
    fireEvent(el, new Event('webkitAnimationEnd', { bubbles: true }))
  }
}

const swipe = (fromX: number, toX: number) => {
  fireEvent.pointerDown(surface(), { clientX: fromX, clientY: 400 })
  fireEvent.pointerUp(surface(), { clientX: toX, clientY: 410 })
  fireEvent.click(surface())
}

describe('StoryPlayer', () => {
  it('starts on the first slide with an accessible label', () => {
    render(<Harness />)
    expect(currentLabel()).toBe('Folie 1 von 3: Eins')
  })

  it('uses 8 s by default and the per-slide duration when given', () => {
    render(<Harness />)
    expect(progress().style.animation).toContain('8000ms')
    fireEvent.click(screen.getByRole('button', { name: 'Nächste Folie' }))
    expect(progress().style.animation).toContain('10000ms')
  })

  it('toggles pause when tapping anywhere on the slide', () => {
    render(<Harness />)
    expect(isPaused()).toBe(false)
    expect(screen.queryByTestId('story-paused-indicator')).toBeNull()

    fireEvent.pointerDown(surface(), { clientX: 200, clientY: 400 })
    fireEvent.pointerUp(surface(), { clientX: 202, clientY: 401 })
    fireEvent.click(surface())
    expect(isPaused()).toBe(true)
    expect(screen.queryByTestId('story-paused-indicator')).not.toBeNull()
    expect(currentLabel()).toBe('Folie 1 von 3: Eins')

    fireEvent.click(surface())
    expect(isPaused()).toBe(false)
  })

  it('navigates by swiping without toggling pause', () => {
    render(<Harness />)
    swipe(300, 100)
    expect(currentLabel()).toBe('Folie 2 von 3: Zwei')
    expect(isPaused()).toBe(false)
    swipe(100, 300)
    expect(currentLabel()).toBe('Folie 1 von 3: Eins')
  })

  it('counts the next tap after a swipe that fired no click', () => {
    render(<Harness />)
    fireEvent.pointerDown(surface(), { clientX: 300, clientY: 400 })
    fireEvent.pointerUp(surface(), { clientX: 100, clientY: 400 })
    expect(currentLabel()).toBe('Folie 2 von 3: Zwei')
    // no click (touch pan) — the following tap must still pause
    fireEvent.pointerDown(surface(), { clientX: 200, clientY: 400 })
    fireEvent.pointerUp(surface(), { clientX: 200, clientY: 400 })
    fireEvent.click(surface())
    expect(isPaused()).toBe(true)
  })

  it('navigates with the chevron buttons and resumes playback', () => {
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: 'Pausieren' }))
    expect(isPaused()).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Nächste Folie' }))
    expect(currentLabel()).toBe('Folie 2 von 3: Zwei')
    expect(isPaused()).toBe(false)
    fireEvent.click(screen.getByRole('button', { name: 'Vorherige Folie' }))
    expect(currentLabel()).toBe('Folie 1 von 3: Eins')
  })

  it('stays on the first slide when going back', () => {
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: 'Vorherige Folie' }))
    expect(currentLabel()).toBe('Folie 1 von 3: Eins')
  })

  it('handles the keyboard: arrows navigate, Space pauses, Escape closes', () => {
    const onClose = vi.fn()
    render(<Harness onClose={onClose} />)
    fireEvent.keyDown(window, { key: 'ArrowRight' })
    expect(currentLabel()).toBe('Folie 2 von 3: Zwei')
    fireEvent.keyDown(window, { key: ' ' })
    expect(isPaused()).toBe(true)
    expect(currentLabel()).toBe('Folie 2 von 3: Zwei')
    fireEvent.keyDown(window, { key: 'ArrowLeft' })
    expect(currentLabel()).toBe('Folie 1 von 3: Eins')
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('advances when the progress animation ends', () => {
    render(<Harness />)
    endAnimation()
    expect(currentLabel()).toBe('Folie 2 von 3: Zwei')
  })

  it('does not auto-advance past the last slide', () => {
    render(<Harness />)
    endAnimation()
    endAnimation()
    expect(currentLabel()).toBe('Folie 3 von 3: Drei')
    endAnimation()
    expect(currentLabel()).toBe('Folie 3 von 3: Drei')
  })

  it('pauses via the header button', () => {
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: 'Pausieren' }))
    expect(isPaused()).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Abspielen' }))
    expect(isPaused()).toBe(false)
  })

  it('closes via the close button', () => {
    const onClose = vi.fn()
    render(<Harness onClose={onClose} />)
    fireEvent.click(screen.getByRole('button', { name: 'Schliessen' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
