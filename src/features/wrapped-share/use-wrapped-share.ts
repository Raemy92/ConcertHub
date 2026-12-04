import { useCallback, useRef, useState } from 'react'

import { shareOrDownloadImage } from '@/shared/lib/share'

import { renderWrappedShareImage, ShareImageInput } from './render-share-image'

export type WrappedShareState = 'idle' | 'busy' | 'done' | 'error'

/**
 * "Teilen" on the Wrapped summary: renders the share image and hands it to the
 * native share sheet, or downloads it. Cancelling shows no message.
 */
export const useWrappedShare = (input: ShareImageInput) => {
  const [state, setState] = useState<WrappedShareState>('idle')
  const [message, setMessage] = useState<string | undefined>()
  const inputRef = useRef(input)
  inputRef.current = input
  const busyRef = useRef(false)

  const share = useCallback(async () => {
    if (busyRef.current) return
    busyRef.current = true
    setState('busy')
    setMessage(undefined)
    const { year } = inputRef.current
    try {
      const blob = await renderWrappedShareImage(inputRef.current)
      const file = new File([blob], `concerthub-wrapped-${year}.png`, {
        type: 'image/png'
      })
      const result = await shareOrDownloadImage(file, {
        title: `ConcertHub Wrapped ${year}`,
        text: `Mein Konzertjahr ${year} auf ConcertHub`
      })
      if (result === 'failed') {
        setState('error')
        setMessage('Teilen hat leider nicht geklappt.')
      } else {
        setState('done')
        setMessage(result === 'downloaded' ? 'Bild gespeichert.' : undefined)
      }
    } catch (e) {
      console.error(e)
      setState('error')
      setMessage('Bild konnte nicht erstellt werden.')
    } finally {
      busyRef.current = false
    }
  }, [])

  return { share, state, message }
}
