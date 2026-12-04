import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  type MockInstance,
  vi
} from 'vitest'

import { shareOrDownloadImage } from './share-image'

const define = (key: 'share' | 'canShare', value: unknown) =>
  Object.defineProperty(navigator, key, {
    value,
    configurable: true,
    writable: true
  })

const remove = (key: 'share' | 'canShare') => {
  delete (navigator as Navigator)[key]
}

const file = () =>
  new File(['png'], 'concerthub-wrapped-2026.png', {
    type: 'image/png'
  })

let clickSpy: MockInstance<() => void>

beforeEach(() => {
  URL.createObjectURL = vi.fn(() => 'blob:mock')
  URL.revokeObjectURL = vi.fn()
  clickSpy = vi
    .spyOn(HTMLAnchorElement.prototype, 'click')
    .mockImplementation(() => {})
})

afterEach(() => {
  remove('share')
  remove('canShare')
  clickSpy.mockRestore()
})

describe('shareOrDownloadImage', () => {
  it('shares via the native sheet when files can be shared', async () => {
    const share = vi.fn().mockResolvedValue(undefined)
    define('share', share)
    define('canShare', () => true)

    const result = await shareOrDownloadImage(file(), {
      title: 'Wrapped',
      text: 'Mein Jahr'
    })

    expect(result).toBe('shared')
    expect(share).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Wrapped', text: 'Mein Jahr' })
    )
    expect(clickSpy).not.toHaveBeenCalled()
  })

  it('returns "cancelled" when the user dismisses the sheet', async () => {
    const abort = new Error('cancelled')
    abort.name = 'AbortError'
    define('share', vi.fn().mockRejectedValue(abort))
    define('canShare', () => true)

    expect(await shareOrDownloadImage(file(), { title: 'Wrapped' })).toBe(
      'cancelled'
    )
    expect(clickSpy).not.toHaveBeenCalled()
  })

  it('downloads when files cannot be shared', async () => {
    define('share', vi.fn())
    define('canShare', () => false)

    expect(await shareOrDownloadImage(file(), { title: 'Wrapped' })).toBe(
      'downloaded'
    )
    expect(clickSpy).toHaveBeenCalledTimes(1)
  })

  it('downloads when the Web Share API is missing', async () => {
    remove('share')
    remove('canShare')

    expect(await shareOrDownloadImage(file(), { title: 'Wrapped' })).toBe(
      'downloaded'
    )
  })

  it('falls back to download when sharing fails otherwise', async () => {
    const notAllowed = new Error('no gesture')
    notAllowed.name = 'NotAllowedError'
    define('share', vi.fn().mockRejectedValue(notAllowed))
    define('canShare', () => true)

    expect(await shareOrDownloadImage(file(), { title: 'Wrapped' })).toBe(
      'downloaded'
    )
  })

  it('returns "failed" when the download cannot be started', async () => {
    URL.createObjectURL = vi.fn(() => {
      throw new Error('nope')
    })
    expect(await shareOrDownloadImage(file(), { title: 'Wrapped' })).toBe(
      'failed'
    )
  })
})
