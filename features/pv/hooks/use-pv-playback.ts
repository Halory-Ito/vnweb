import { useEffect, useState } from 'react'

export { getPlayableUrl } from '../lib/pv-utils'

export function usePvVideo(url: string) {
  const [video, setVideo] = useState<HTMLVideoElement | null>(null)
  const [hasError, setHasError] = useState(false)

  useEffect(() => {
    if (!video) return
    video.volume = 0.5
    if (/steamstatic\.com|steamcdn-a\.akamaihd\.net|valvesoftware\.com/i.test(url)) {
      video.crossOrigin = 'anonymous'
    }
    video.src = url
    video.load()
    return () => {
      video.pause()
      video.removeAttribute('src')
      video.load()
    }
  }, [url, video])

  return { setVideo, hasError, onError: () => setHasError(true) }
}
