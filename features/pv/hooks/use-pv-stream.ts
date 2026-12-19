import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'

import { createShaka, manifestMime } from '../lib/shaka'
import { getPvDash } from '../pv-api'
import { useQualityNotice } from './use-quality-notice'

import type shaka from 'shaka-player'

export function usePvStream(url: string, online: boolean, autoPlay: boolean) {
  const [video, setVideo] = useState<HTMLVideoElement | null>(null)
  const [failed, setFailed] = useState(false)
  const [levels, setLevels] = useState<number[]>([])
  const [quality, setQuality] = useState('auto')
  const player = useRef<shaka.Player | null>(null)
  const notice = useQualityNotice()
  const client = useQueryClient()
  const query = useQuery({
    queryKey: ['pv-dash', url],
    enabled: online && !failed,
    queryFn: async ({ signal }) => {
      const { manifest, publication } = await getPvDash(url, signal)
      if (!signal.aborted) client.setQueryData(['pv-publication', url], publication)
      return manifest
    },
    retry: false,
    staleTime: Infinity,
    gcTime: 0,
  })
  const manifest = online ? query.data : url
  useEffect(() => {
    if (!manifest || !video || failed) return
    let cancelled = false
    let instance: shaka.Player | undefined
    function fail() {
      if (cancelled) return
      notice.fail()
      setFailed(true)
    }
    function resize() {
      if (!cancelled && video?.videoHeight) notice.confirm(video.videoHeight)
    }
    const timer = setTimeout(fail, 45000)
    async function start(element: HTMLVideoElement, src: string) {
      const engine = await createShaka()
      if (cancelled) {
        await engine.destroy()
        return
      }
      instance = engine
      player.current = engine
      engine.configure({
        streaming: { observeQualityChanges: true, bufferingGoal: 12, bufferBehind: 15 },
      })
      engine.addEventListener('error', (event: Event) => {
        const error = (event as Event & { detail?: { severity: number } }).detail
        if (error?.severity === 2) fail()
      })
      engine.addEventListener('mediaqualitychanged', (event: Event) => {
        const info = (event as Event & { mediaQuality?: { contentType: string; height: number } })
          .mediaQuality
        if (!cancelled && info?.contentType === 'video' && info.height) notice.confirm(info.height)
      })
      const refresh = () => {
        if (cancelled) return
        const heights = engine
          .getVideoTracks()
          .map((track) => track.height)
          .filter((h): h is number => !!h)
        setLevels([...new Set(heights)].sort((a, b) => b - a))
      }
      element.volume = 0.5
      await engine.attach(element)
      if (cancelled) return
      await engine.load(src, null, manifestMime(src))
      if (cancelled) return
      clearTimeout(timer)
      refresh()
      engine.addEventListener('trackschanged', refresh)
      if (autoPlay) void element.play().catch(() => undefined)
    }
    video.addEventListener('resize', resize)
    void start(video, manifest).catch(fail)
    return () => {
      cancelled = true
      clearTimeout(timer)
      video.removeEventListener('resize', resize)
      player.current = null
      void instance?.destroy()
    }
  }, [manifest, video, autoPlay, failed, notice])
  function select(id: string) {
    const engine = player.current
    if (!engine || id === quality) return
    const height = id === 'auto' ? 0 : Number(id)
    notice.start(height)
    try {
      if (!height) {
        engine.configure({ abr: { enabled: true } })
        if (!engine.getConfiguration().abr.enabled) throw new Error()
        notice.confirm(0)
      } else {
        const track = engine.getVideoTracks().find((t) => t.height === height)
        if (!track) throw new Error()
        engine.configure({ abr: { enabled: false } })
        engine.selectVideoTrack(track, true, video?.paused ? 0 : 2)
        if (video?.videoHeight === height) notice.confirm(height)
      }
      setQuality(id)
    } catch {
      engine.configure({ abr: { enabled: true } })
      setQuality('auto')
      notice.fail()
    }
  }
  return {
    setVideo,
    levels,
    quality,
    select,
    manifest,
    failed: failed || query.isError || manifest === null,
  }
}
