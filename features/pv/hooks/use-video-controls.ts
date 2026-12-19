import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { toast } from 'sonner'

import { usePlayerScreen } from './use-pv-fullscreen'

export function useVideoControls(setVideo: (node: HTMLVideoElement | null) => void) {
  const screen = usePlayerScreen()
  const [video, attach] = useState<HTMLVideoElement | null>(null)
  const ref = useCallback(
    (node: HTMLVideoElement | null) => {
      attach(node)
      setVideo(node)
    },
    [setVideo],
  )
  const [paused, setPaused] = useState(true)
  const [waiting, setWaiting] = useState(false)
  const [volume, setVolume] = useState(0.5)
  const [rate, setRate] = useState(1)
  const [idle, setIdle] = useState(false)
  const timer = useRef<number>(0)
  const click = useRef<number>(0)
  const wake = useCallback(() => {
    window.clearTimeout(timer.current)
    setIdle(false)
    timer.current = window.setTimeout(() => setIdle(true), 2600)
  }, [])
  useEffect(
    () => () => {
      window.clearTimeout(timer.current)
      window.clearTimeout(click.current)
    },
    [],
  )
  function play() {
    if (!video) return
    if (video.paused)
      void video.play().catch((e) => {
        if (e.name !== 'AbortError') toast.error('无法播放视频')
      })
    else video.pause()
  }
  function adjust(value: number) {
    if (!video) return
    video.volume = Math.min(1, Math.max(0, value))
    video.muted = false
  }
  function mute() {
    if (!video) return
    if (!video.volume) adjust(0.5)
    else video.muted = !video.muted
  }
  function keyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (!video || e.target !== e.currentTarget || e.altKey || e.metaKey || e.ctrlKey) return
    switch (e.key.toLowerCase()) {
      case ' ':
      case 'k':
        play()
        break
      case 'f':
        void screen.toggle()
        break
      case 'm':
        mute()
        break
      case 'arrowup':
        adjust(volume + 0.05)
        break
      case 'arrowdown':
        adjust(volume - 0.05)
        break
      case 'arrowleft':
      case 'arrowright':
        if (Number.isFinite(video.duration))
          video.currentTime = Math.max(
            0,
            Math.min(video.duration, video.currentTime + (e.key === 'ArrowLeft' ? -5 : 5)),
          )
        break
      default:
        return
    }
    e.preventDefault()
    e.stopPropagation()
    wake()
  }
  return {
    ref,
    video,
    screen,
    paused,
    waiting,
    volume,
    rate,
    play,
    adjust,
    mute,
    wake,
    keyDown,
    hidden: idle && !paused && !waiting,
    events: {
      onClick: () => {
        window.clearTimeout(click.current)
        click.current = window.setTimeout(play, 220)
      },
      onDoubleClick: () => window.clearTimeout(click.current),
      onPlay: () => {
        setPaused(false)
        wake()
      },
      onPlaying: () => {
        setWaiting(false)
        setPaused(false)
      },
      onPause: () => {
        setPaused(true)
        setWaiting(false)
      },
      onWaiting: () => setWaiting(true),
      onCanPlay: () => setWaiting(false),
      onVolumeChange: () => {
        if (video) setVolume(video.muted ? 0 : video.volume)
      },
      onRateChange: () => {
        if (video) setRate(video.playbackRate)
      },
    },
  }
}
