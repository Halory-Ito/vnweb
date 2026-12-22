'use client'

import { useEffect, useRef, type RefObject } from 'react'

import {
  getImmersiveTheme,
  type ImmersiveBackgroundId,
  type ImmersiveThemeId,
} from '../lib/immersive-themes'
import { createCanvasState, type VisualizerCanvasState } from '../lib/visualizer-canvas-types'
import { drawVisualizerFrame } from '../lib/visualizer-dispatch'
import { spawnFireworkBurst } from '../lib/visualizer-renderers'

export function useVisualizerCanvasLoop(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  canvasKey: string,
  theme: ImmersiveThemeId,
  background: ImmersiveBackgroundId,
  isPlaying: boolean,
  activeIndex: number,
) {
  const refresh = useRef<() => void>(() => {})
  const themeRef = useRef(theme)
  const backgroundRef = useRef(background)
  const playingRef = useRef(isPlaying)
  const activeIndexRef = useRef(activeIndex)
  const stateRef = useRef<VisualizerCanvasState | null>(null)
  const sizeRef = useRef({ width: 0, height: 0 })

  themeRef.current = theme
  backgroundRef.current = background

  // 仅当真正切换到不同的背景画布标识（canvasKey）时才初始化画布，切换共用背景的歌词样式不重置、不重载
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let rafId = 0
    let phase = 0
    let previous = 0

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      const width = canvas.clientWidth || window.innerWidth
      const height = canvas.clientHeight || window.innerHeight
      sizeRef.current = { width, height }
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      stateRef.current = createCanvasState(width, height)
      refresh.current()
    }

    resize()
    window.addEventListener('resize', resize)

    const render = (now: number) => {
      const { width, height } = sizeRef.current
      const state = stateRef.current
      if (!state) return
      if (previous && now - previous < 1000 / 60 - 1) {
        rafId = window.requestAnimationFrame(render)
        return
      }
      phase += previous ? Math.min(0.05, (now - previous) / 1000) : 0
      previous = now
      const isDark = document.documentElement.classList.contains('dark')
      drawVisualizerFrame(
        ctx,
        width,
        height,
        phase,
        state,
        themeRef.current,
        backgroundRef.current,
        activeIndexRef.current,
        playingRef.current,
        isDark,
      )
      if (playingRef.current && !reduceMotion && !document.hidden) {
        rafId = window.requestAnimationFrame(render)
      }
    }

    const restart = () => {
      window.cancelAnimationFrame(rafId)
      previous = 0
      if (!document.hidden) render(performance.now())
    }
    refresh.current = restart
    document.addEventListener('visibilitychange', restart)
    restart()

    return () => {
      refresh.current = () => {}
      document.removeEventListener('visibilitychange', restart)
      window.removeEventListener('resize', resize)
      window.cancelAnimationFrame(rafId)
    }
  }, [canvasRef, canvasKey])

  useEffect(() => {
    playingRef.current = isPlaying
    refresh.current()
  }, [isPlaying])

  useEffect(() => {
    activeIndexRef.current = activeIndex
    if (!playingRef.current) {
      refresh.current()
      return
    }
    if (themeRef.current === 'hanabi' && backgroundRef.current === 'auto' && stateRef.current) {
      const { width, height } = sizeRef.current
      spawnFireworkBurst(stateRef.current, width, height, getImmersiveTheme('hanabi').palette)
    }
  }, [activeIndex])
}
