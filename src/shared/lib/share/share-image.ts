export type ImageShareResult = 'shared' | 'downloaded' | 'cancelled' | 'failed'

export interface ImageShareInput {
  title: string
  text?: string
}

const download = (file: File): void => {
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = file.name
  link.style.display = 'none'
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 0)
}

/**
 * Hands an image file to the native share sheet when the platform can share
 * files; otherwise (or when sharing fails for another reason than the user
 * cancelling) downloads it.
 */
export async function shareOrDownloadImage(
  file: File,
  input: ImageShareInput
): Promise<ImageShareResult> {
  const data: ShareData = {
    files: [file],
    title: input.title,
    ...(input.text !== undefined ? { text: input.text } : {})
  }

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share(data)
      return 'shared'
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return 'cancelled'
      }
    }
  }

  try {
    download(file)
    return 'downloaded'
  } catch {
    return 'failed'
  }
}
