'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'

import { readGameStream } from '../lib/game-stream'

import type { CaptureSettings } from '../lib/capture-settings'

function stopStream(stream: MediaStream | null) {
  stream?.getTracks().forEach((track) => track.stop())
}

export function useScreenCapture(settings: CaptureSettings) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [isCapturing, setIsCapturing] = useState(false)

  const job = useRef<AbortController | null>(null)
  const [waiting, setWaiting] = useState(false)
  const stopCapture = useCallback(() => {
    job.current?.abort()
    job.current = null
    setWaiting(false)
    if (videoRef.current) {
      delete videoRef.current.dataset.gameTarget
      delete videoRef.current.dataset.gameTop
      delete videoRef.current.dataset.monitor
    }
    stopStream(streamRef.current)
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null

    setIsCapturing(false)
  }, [])

  const captureGame = useCallback(
    async (key: string) => {
      const video = videoRef.current
      if (!video) return
      stopCapture()
      const monitor = key === 'desktop-screen'
      const controller = new AbortController()
      job.current = controller
      setWaiting(true)
      let started = false
      const timer = window.setTimeout(() => {
        if (job.current === controller) {
          stopCapture()
          toast.error(
            monitor
              ? '选择屏幕超时，请重新开始捕获'
              : '未找到游戏窗口，请在捕获设置中选择「指定窗口」',
          )
        }
      }, 30000)
      try {
        await readGameStream(
          key,
          controller.signal,
          (stream) => {
            window.clearTimeout(timer)
            started = true

            streamRef.current = stream
            video.srcObject = stream
            void video.play().catch(() => undefined)
            setWaiting(false)
            setIsCapturing(true)
          },
          video,
          settings,
        )
      } catch {
        if (monitor && !controller.signal.aborted) {
          toast.error(started ? '显示器捕获已中断，请重新选择屏幕' : '未开始整屏捕获')
        } else if (!controller.signal.aborted && !started)
          toast.error('游戏已启动，自动捕获失败，请在捕获设置中选择「指定窗口」')
      } finally {
        window.clearTimeout(timer)
        if (job.current === controller) stopCapture()
      }
    },
    [stopCapture, settings],
  )

  const startCapture = useCallback(
    async (manual = false) => {
      const screen = settings.mode === 'screen'
      if (
        !manual &&
        screen &&
        /Windows/.test(navigator.userAgent) &&
        ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
      )
        return captureGame('desktop-screen')
      if (!navigator.mediaDevices?.getDisplayMedia) {
        toast.error('当前环境不支持屏幕捕获')
        return
      }

      try {
        const video: MediaTrackConstraints & { cursor: 'always' | 'never' } = {
          displaySurface: screen ? 'monitor' : 'window',
          frameRate: Number(settings.fps),
          cursor: settings.cursor === 'never' ? 'never' : 'always',
        }
        const stream = await navigator.mediaDevices.getDisplayMedia({
          video,
          audio: false,
        })
        const [track] = stream.getVideoTracks()
        // displaySurface is a picker preference. Validate the actual selection.
        if (track?.getSettings().displaySurface !== (screen ? 'monitor' : 'window')) {
          stopStream(stream)
          toast.error(screen ? '请在「整个屏幕」中选择显示器' : '请在「窗口」中选择指定窗口')
          return
        }
        if (!videoRef.current || job.current || streamRef.current) {
          stopStream(stream)
          return
        }
        streamRef.current = stream

        track?.addEventListener('ended', () => {
          if (streamRef.current === stream) stopCapture()
        })
        videoRef.current.srcObject = stream
        await videoRef.current.play().catch(() => undefined)
        if (streamRef.current === stream) setIsCapturing(true)
      } catch (error) {
        if (error instanceof DOMException && error.name === 'NotAllowedError') return
        toast.error('无法开始屏幕捕获')
      }
    },
    [stopCapture, captureGame, settings],
  )

  useEffect(() => {
    return () => {
      job.current?.abort()
      stopStream(streamRef.current)
    }
  }, [])

  return {
    videoRef,
    waiting,
    captureGame: (key: string) => (settings.mode === 'screen' ? startCapture() : captureGame(key)),
    isCapturing,
    pickManually: () => {
      stopCapture()
      void startCapture(true)
    },
    startCapture,
    stopCapture,
  }
}
