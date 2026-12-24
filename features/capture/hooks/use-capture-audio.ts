'use client'

import { useMutation, useQuery } from '@tanstack/react-query'
import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'

import { captureAudioAvailableApi, captureAudioStreamApi } from '../capture-api'
import { playCaptureAudio } from '../lib/play-capture-audio'

export function useCaptureAudio(token: string) {
  const status = useQuery({
    queryKey: ['capture', 'audio', token],
    queryFn: ({ signal }) => captureAudioAvailableApi(token, signal),
    enabled: !!token,
    refetchInterval: 2500,
    retry: false,
    gcTime: 0,
  })
  const available = Boolean(token && status.data)
  const session = useRef<{ controller: AbortController; context: AudioContext } | null>(null)
  const [playing, setPlaying] = useState(false)
  const stop = useCallback(() => {
    const current = session.current
    session.current = null
    if (current) {
      current.controller.abort()
      void current.context.close().catch(() => undefined)
    }
    setPlaying(false)
  }, [])
  useEffect(() => {
    if (!available) stop()
    return stop
  }, [token, available, stop])
  const listen = useMutation({
    mutationFn: async ({
      controller,
      context,
    }: {
      controller: AbortController
      context: AudioContext
    }) => {
      const stream = await captureAudioStreamApi(token, controller.signal)
      await playCaptureAudio(stream, context, controller.signal)
    },
    networkMode: 'always',
    retry: false,
    gcTime: 0,
    onSettled: async (_, error, current) => {
      if (session.current !== current) return
      stop()
      const result = await status.refetch()
      if (result.data)
        toast.error(error ? '无法播放共享声音，请重试' : '音频流已断开，请重新开启声音')
    },
  })
  function toggle() {
    if (session.current) return stop()
    if (!available) return
    try {
      const context = new AudioContext({ latencyHint: 'interactive' })
      const current = { controller: new AbortController(), context }
      session.current = current
      setPlaying(true)
      void context
        .resume()
        .then(() => {
          if (session.current === current) listen.mutate(current)
        })
        .catch(() => {
          if (session.current === current) {
            stop()
            toast.error('浏览器无法开启声音')
          }
        })
    } catch {
      toast.error('当前浏览器不支持实时音频')
    }
  }
  return { available, playing, toggle }
}
