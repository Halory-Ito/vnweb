'use client'

import { useMutation } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'

import {
  configureCaptureAudioApi,
  captureMouseApi,
  captureWindowsApi,
  startCaptureShareApi,
  stopCaptureShareApi,
  uploadCaptureFrameApi,
} from '../capture-api'
import { frameSize, qualityPercent, type CaptureSettings } from '../lib/capture-settings'

import type { Binding } from '../lib/capture-hotkeys'
import type { RefObject } from 'react'

async function grabJpegFrame(
  canvas: HTMLCanvasElement,
  video: HTMLVideoElement,
  top: number,
  settings: CaptureSettings,
) {
  if (video.videoWidth === 0 || video.videoHeight === 0) return null
  const height = video.videoHeight - top
  if (height <= 0) return null
  const [width, outputHeight] = frameSize(video.videoWidth, height, settings.resolution)
  if (canvas.width !== width || canvas.height !== outputHeight) {
    canvas.width = width
    canvas.height = outputHeight
  }
  const context = canvas.getContext('2d')
  if (!context) return null
  context.drawImage(video, 0, top, video.videoWidth, height, 0, 0, canvas.width, canvas.height)
  // Stay within the frame route's 8 MiB limit for high-detail 4K displays.
  const encode = (quality: number) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
  let frame = await encode(qualityPercent[settings.quality] / 100)
  for (const quality of [0.85, 0.65, 0.45]) {
    if (!frame || frame.size <= 8 * 1024 * 1024) break
    if (quality < qualityPercent[settings.quality] / 100) frame = await encode(quality)
  }
  return frame
}

export function useCaptureShare(
  videoRef: RefObject<HTMLVideoElement | null>,
  isCapturing: boolean,
  top: number | null,
  settings: CaptureSettings,
  bindings: Binding[],
) {
  const [sharing, setSharing] = useState(false)
  const [urls, setUrls] = useState<string[]>([])
  const tokenRef = useRef('')
  const uploadingRef = useRef(false)

  const [audio, setAudio] = useState(false)
  const sound = useMutation({
    mutationFn: async () => {
      const token = tokenRef.current
      if (!token) return
      await configureCaptureAudioApi(token, !audio)
      if (token === tokenRef.current) setAudio(!audio)
    },
    retry: false,
    onError: () => toast.error('无法切换系统声音，请在 Windows 本机通过 localhost 或桌面端操作'),
  })
  const [mouse, setMouse] = useState(false)
  const [windowMode, setWindowMode] = useState(false)
  const [canAlign, setCanAlign] = useState(false)
  const [targets, setTargets] = useState<{ id: string; title: string }[]>([])

  const permission = useMutation({
    mutationFn: async ({
      mode,
      target,
    }: {
      mode: 'desktop' | 'window' | 'off'
      target?: string
    }) => {
      const token = tokenRef.current
      if (!token) return
      const stream = videoRef.current?.srcObject
      const track = stream instanceof MediaStream ? stream.getVideoTracks()[0] : undefined
      const gameTarget = videoRef.current?.dataset.gameTarget
      const surface = gameTarget ? 'window' : track?.getSettings().displaySurface
      target ??= gameTarget
      if (mode !== 'off' && track?.readyState !== 'live') throw new Error('请先开始捕获')
      if (mode === 'window') {
        if (!track || surface !== 'window') throw new Error('请先捕获单个窗口')
        if (!target) {
          const windows = await captureWindowsApi(token)
          if (!windows.length) throw new Error('未找到可控制的窗口')
          if (token !== tokenRef.current) return
          const matches = windows.filter((item) => item.title.trim() === track.label.trim())
          if (matches.length !== 1) {
            setTargets(windows)
            return
          }
          target = matches[0].id
        }
        if (track.readyState !== 'live' || token !== tokenRef.current) return
      }
      await captureMouseApi(token, {
        action: 'configure',
        enabled: mode !== 'off',
        target: mode === 'window' ? target : undefined,
      })
      setTargets([])
      if (token === tokenRef.current) {
        setMouse(mode !== 'off')
        setWindowMode(mode === 'window')
        setCanAlign(surface === 'window')
      }
    },
    onError: (error, { mode }) => {
      if (isAxiosError(error)) {
        if (error.response?.status === 503 && mode !== 'off') {
          setMouse(true)
          setWindowMode(mode === 'window')
        }
        toast.error(error.response?.data?.error || '无法连接鼠标服务')
      } else toast.error(error.message)
    },
  })
  const stopShare = useCallback(async () => {
    const token = tokenRef.current

    tokenRef.current = ''
    setTargets([])
    setWindowMode(false)
    setCanAlign(false)
    setAudio(false)
    setMouse(false)
    setSharing(false)
    setUrls([])
    if (!token) return
    try {
      await stopCaptureShareApi(token)
    } catch {
      // Sharing may already have ended.
    }
  }, [])

  const starting = useRef(false)
  const autoStarted = useRef(false)
  const configure = permission.mutate
  const startShare = useCallback(async () => {
    if (!isCapturing) {
      toast.error('请先开始捕获')
      return
    }
    if (starting.current || tokenRef.current) return
    starting.current = true
    try {
      const source = videoRef.current?.srcObject
      const track = source instanceof MediaStream ? source.getVideoTracks()[0] : undefined
      const result = await startCaptureShareApi(
        settings,
        bindings,
        videoRef.current?.dataset.gameTarget,
        track?.getSettings().displaySurface === 'window' ? track.label : undefined,
        videoRef.current?.dataset.monitor
          ? JSON.parse(videoRef.current.dataset.monitor)
          : undefined,
      )
      if (!source || videoRef.current?.srcObject !== source || track?.readyState !== 'live') {
        await stopCaptureShareApi(result.token)
        return
      }
      tokenRef.current = result.token
      setAudio(result.desktop && settings.audio === 'system')
      setMouse(settings.mouse === 'on' && result.desktop && !result.needsTarget)
      setWindowMode(result.windowMode)
      const video = videoRef.current
      const stream = video?.srcObject
      setCanAlign(
        Boolean(
          video?.dataset.gameTarget ||
          (stream instanceof MediaStream &&
            stream.getVideoTracks()[0]?.getSettings().displaySurface === 'window'),
        ),
      )
      if (!result.desktop && (settings.mouse === 'on' || settings.audio === 'system'))
        toast.warning('当前仅共享画面，鼠标和声音需在 Windows 本机开启')
      setUrls(result.urls)
      setSharing(true)
      if (result.needsTarget) configure({ mode: 'window' })
    } catch {
      toast.error('无法开启局域网共享')
    } finally {
      starting.current = false
    }
  }, [configure, isCapturing, videoRef, settings, bindings])

  useEffect(() => {
    if (!isCapturing) {
      autoStarted.current = false
      return
    }
    if (settings.share === 'auto' && !autoStarted.current && top !== null) {
      autoStarted.current = true
      void startShare()
    }
  }, [isCapturing, settings.share, startShare, top])

  useEffect(() => {
    if (!sharing || !isCapturing || top === null) return
    let cancelled = false
    const canvas = document.createElement('canvas')
    const timer = window.setInterval(
      () => {
        const video = videoRef.current
        const token = tokenRef.current
        if (!video || !token || uploadingRef.current) return
        uploadingRef.current = true
        const fraction = top / video.videoHeight
        void grabJpegFrame(canvas, video, top, settings)
          .then(async (frame) => {
            if (cancelled || !frame || token !== tokenRef.current) return
            await uploadCaptureFrameApi(token, frame, fraction)
          })
          .catch(() => undefined)
          .finally(() => {
            uploadingRef.current = false
          })
      },
      Math.round(1000 / Number(settings.fps)),
    )
    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [isCapturing, sharing, videoRef, top, settings])

  useEffect(() => {
    if (!isCapturing && sharing) void stopShare()
  }, [isCapturing, sharing, stopShare])

  useEffect(() => {
    return () => {
      const token = tokenRef.current
      if (token) void stopCaptureShareApi(token)
    }
  }, [])

  return {
    audio,
    sound,
    mouse,
    windowMode,
    canAlign,
    toggleAlignment: () => configure({ mode: windowMode ? 'desktop' : 'window' }),
    selectTarget: (target: string) => configure({ mode: 'window', target }),
    targets,
    dismissTargets: () => setTargets([]),
    permission,
    toggleMouse: () => {
      configure({ mode: mouse ? 'off' : canAlign ? settings.alignment : 'desktop' })
    },
    sharing,
    urls,
    startShare,
    stopShare,
  }
}
