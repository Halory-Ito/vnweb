import { isHlsUrl } from './pv-utils'

export function isAdaptiveUrl(url: string) {
  return isHlsUrl(url) || /\.mpd$/i.test(new URL(url, 'https://local.invalid').pathname)
}

export function manifestMime(url: string) {
  return isHlsUrl(url) ? 'application/x-mpegurl' : 'application/dash+xml'
}

let initialized = false
export async function createShaka() {
  const { default: shaka } = await import('shaka-player')
  if (!initialized) {
    shaka.polyfill.installAll()
    initialized = true
  }
  if (!shaka.Player.isBrowserSupported()) throw new Error('Unsupported media engine')
  return new shaka.Player()
}
