import { useQuery } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { useState, useEffect } from 'react'

import { getOnlinePv, getPvPublication } from '../pv-api'
import { useQualityNotice } from './use-quality-notice'

export function useOnlinePv(url: string) {
  const notice = useQualityNotice()
  const [height, setHeight] = useState(0)
  const [resume, setResume] = useState<{
    time: number
    paused: boolean
    volume: number
    muted: boolean
    rate: number
  }>()
  const qualities = useQuery({
    queryKey: ['pv-publication', url],
    queryFn: ({ signal }) => getPvPublication(url, signal),
    enabled: !!url,
    staleTime: 300000,
    retry: false,
    refetchOnWindowFocus: false,
  })
  function changeHeight(next: number, video: HTMLVideoElement | null) {
    if (next === height) return
    notice.start(next)
    if (video)
      setResume({
        time: video.currentTime,
        paused: video.paused,
        volume: video.volume,
        muted: video.muted,
        rate: video.playbackRate,
      })
    setHeight(next)
  }
  function restore(video: HTMLVideoElement) {
    notice.confirm(height)
    if (!resume) return
    video.currentTime = resume.time
    video.volume = resume.volume
    video.muted = resume.muted
    video.playbackRate = resume.rate
  }
  const query = useQuery({
    queryKey: ['online-pv', url, height],
    enabled: !!url,
    queryFn: ({ signal }) => getOnlinePv(url, signal, height),
    retry: false,
    staleTime: Infinity,
    gcTime: 0,
  })
  const [preview, setPreview] = useState<{ url: string; src: string; height: number }>()
  const blob = query.data
  useEffect(() => {
    if (query.isError) notice.fail()
  }, [query.isError, notice])
  useEffect(() => {
    if (!blob) return
    const src = URL.createObjectURL(blob)
    setPreview({ url, src, height })
    return () => URL.revokeObjectURL(src)
  }, [blob, url, height])
  const status = isAxiosError(query.error) ? query.error.response?.status : null
  const error = !query.isError
    ? ''
    : status === 403
      ? '请先在设置中启用该视频平台'
      : status === 409
        ? '请先安装视频解析工具'
        : status === 413
          ? '视频超过 500 MB'
          : '视频解析失败，请检查网络或访问权限'
  return {
    height,
    changeHeight,
    restore,
    onPlaybackError: notice.fail,
    paused: resume?.paused,
    qualities,
    retryQualities: (open: boolean) => {
      if (open && qualities.isError) void qualities.refetch()
    },
    source: blob && preview?.url === url && preview.height === height ? preview.src : '',
    error,
    loading: !!url && !error,
    retry: () => void query.refetch(),
  }
}
