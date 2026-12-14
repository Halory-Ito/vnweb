import { useAtomValue } from 'jotai'
import { useCallback, useState, type SyntheticEvent } from 'react'

import { gameCoverStyleAtom } from '@/lib/settings/game-card-appearance'

export function useGameCoverArtwork(cover: string, background: string, logo: string) {
  const coverStyle = useAtomValue(gameCoverStyleAtom)
  const [failedImages, setFailedImages] = useState<ReadonlySet<string>>(() => new Set())
  const [dimensions, setDimensions] = useState<{ src: string; width: number; height: number }>()
  const canShow = (src: string) => Boolean(src) && !failedImages.has(src)
  const isParallax = coverStyle === 'parallax'
  const artwork = [cover, background].find(canShow) ?? ''
  const naturalSize =
    dimensions?.src === artwork ? { width: dimensions.width, height: dimensions.height } : null
  const isLandscape =
    isParallax && (naturalSize ? naturalSize.width > naturalSize.height : artwork === background)

  const markFailed = useCallback((src: string) => {
    setFailedImages((previous) => (previous.has(src) ? previous : new Set(previous).add(src)))
  }, [])

  const measureArtwork = useCallback(
    (image: HTMLImageElement | null) => {
      if (!image?.complete) return
      if (!image.naturalWidth || !image.naturalHeight) {
        markFailed(artwork)
        return
      }

      const { naturalWidth: width, naturalHeight: height } = image
      setDimensions((previous) =>
        previous?.src === artwork && previous.width === width && previous.height === height
          ? previous
          : { src: artwork, width, height },
      )
    },
    [artwork, markFailed],
  )

  return {
    artwork,
    isParallax,
    isLandscape,
    naturalSize,
    foreground: isParallax && logo !== artwork && canShow(logo) ? logo : '',
    measureArtwork,
    onArtworkLoad: (event: SyntheticEvent<HTMLImageElement>) => measureArtwork(event.currentTarget),
    markFailed,
  }
}
