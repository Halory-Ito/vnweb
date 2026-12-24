'use client'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useState, type RefObject } from 'react'

import { captureInsetApi } from '../capture-api'

export function useWindowCrop(
  videoRef: RefObject<HTMLVideoElement | null>,
  active: boolean,
  hideTitle: boolean,
) {
  const [source, setSource] = useState<{ label: string; width: number; height: number } | null>(
    null,
  )
  const [enabled, setEnabled] = useState(false)
  const [manual, setManual] = useState<number | null>(null)
  useEffect(() => {
    const video = videoRef.current
    const stream = video?.srcObject
    const track = stream instanceof MediaStream ? stream.getVideoTracks()[0] : undefined
    if (
      !active ||
      !video ||
      (!video.dataset.gameTarget && track?.getSettings().displaySurface !== 'window')
    ) {
      setSource(null)
      setEnabled(false)
      setManual(null)
      return
    }
    setEnabled(hideTitle)
    const resize = () =>
      setSource({ label: track?.label ?? '', width: video.videoWidth, height: video.videoHeight })
    resize()
    video.addEventListener('resize', resize)
    return () => video.removeEventListener('resize', resize)
  }, [active, videoRef, hideTitle])
  const inset = useQuery({
    queryKey: ['capture', 'inset', source],
    enabled:
      !videoRef.current?.dataset.gameTarget &&
      enabled &&
      !!source?.width &&
      !!source.height &&
      manual === null,
    queryFn: () => (source ? captureInsetApi(source.label, source.width, source.height) : null),
    retry: false,
    refetchOnWindowFocus: false,
    gcTime: 0,
  })
  const max = Math.max(0, (source?.height ?? 1) - 1)
  const nativeTop = videoRef.current?.dataset.gameTop
  const top = enabled
    ? Math.min(
        max,
        Math.max(
          0,
          Math.round(manual ?? (nativeTop !== undefined ? Number(nativeTop) : (inset.data ?? 32))),
        ),
      )
    : 0
  return {
    pending:
      (active && hideTitle && !source) ||
      (enabled && manual === null && (inset.isFetching || !source?.height)),
    source,
    enabled,
    top,
    max,
    setManual,
    toggle: () => {
      setManual(null)
      setEnabled(!enabled)
    },
  }
}
