import { getDirectPvUrl } from './pv-utils'
import { isAdaptiveUrl, manifestMime, createShaka } from './shaka'

export function readPvDuration(url: string, timeoutMs = 5000): Promise<number | null> {
  const mediaUrl = getDirectPvUrl(url)
  if (!mediaUrl) return Promise.resolve(null)
  return new Promise((resolve) => {
    const video = document.createElement('video')
    video.preload = 'metadata'
    let settled = false
    let disposeStream: (() => void) | undefined
    const timeout = setTimeout(() => finish(null), timeoutMs)

    function finish(duration: number | null) {
      if (settled) return
      settled = true
      clearTimeout(timeout)
      disposeStream?.()
      video.onloadedmetadata = null
      video.ondurationchange = null
      video.onerror = null
      video.removeAttribute('src')
      video.load()
      resolve(duration)
    }

    function readMetadata() {
      if (Number.isFinite(video.duration) && video.duration > 0) {
        finish(Math.max(1, Math.round(video.duration)))
      }
    }

    async function load() {
      video.onloadedmetadata = readMetadata
      video.ondurationchange = readMetadata
      video.onerror = () => finish(null)

      if (!isAdaptiveUrl(mediaUrl)) {
        video.src = mediaUrl
        return
      }
      const player = await createShaka()
      if (settled) {
        await player.destroy()
        return
      }
      disposeStream = () => void player.destroy()
      await player.attach(video)
      if (!settled) await player.load(mediaUrl, null, manifestMime(mediaUrl))
    }

    void load().catch(() => finish(null))
  })
}
