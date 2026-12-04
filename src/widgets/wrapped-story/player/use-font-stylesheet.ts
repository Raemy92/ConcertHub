import { useEffect } from 'react'

/**
 * Injects a font stylesheet `<link>` once (kept afterwards so a second visit
 * is instant; the service worker caches Google Fonts at runtime). No-op
 * without `href`.
 */
export const useFontStylesheet = (href: string | undefined) => {
  useEffect(() => {
    if (!href) return
    const exists = Array.from(
      document.querySelectorAll<HTMLLinkElement>('link[data-wrapped-font]')
    ).some((link) => link.href === href)
    if (exists) return
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = href
    link.dataset.wrappedFont = 'true'
    document.head.appendChild(link)
  }, [href])
}
