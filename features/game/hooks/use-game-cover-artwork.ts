import { useAtomValue } from 'jotai'
import { useCallback, useState, type SyntheticEvent } from 'react'

import { gameCoverStyleAtom } from '@/lib/settings/game-card-appearance'

export function useGameCoverArtwork(cover: string, background: string, logo: string) {
  const coverStyle = useAtomValue(gameCoverStyleAtom)
  const [failedImages, setFailedImages] = useState<ReadonlySet<string>>(() => new Set())
  const [orientation, setOrientation] = useState<{ src: string; isLandscape: boolean }>()
  const canShow = (src: string) => Boolean(src) && !failedImages.has(src)
  const isParallax = coverStyle === 'parallax'
  const artwork = [cover, background].find(canShow) ?? ''
  const isLandscape =
    isParallax && (orientation?.src === artwork ? orientation.isLandscape : artwork === background)

  const markFailed = useCallback((src: string) => {
    setFailedImages((previous) => (previous.has(src) ? previous : new Set(previous).add(src)))
  }, [])

  const measureArtwork = useCallback(
    (image: HTMLImageElement | null) => {
      if (!isParallax || !image?.complete) return
      if (!image.naturalWidth || !image.naturalHeight) {
        markFailed(artwork)
        return
      }

      const isLandscape = image.naturalWidth > image.naturalHeight
      setOrientation((previous) =>
        previous?.src === artwork && previous.isLandscape === isLandscape
          ? previous
          : { src: artwork, isLandscape },
      )
    },
    [artwork, isParallax, markFailed],
  )

  return {
    artwork,
    isParallax,
    isLandscape,
    foreground: isParallax && logo !== artwork && canShow(logo) ? logo : '',
    measureArtwork,
    onArtworkLoad: (event: SyntheticEvent<HTMLImageElement>) => measureArtwork(event.currentTarget),
    markFailed,
  }
}
