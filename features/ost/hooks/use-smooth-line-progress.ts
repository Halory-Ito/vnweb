'use client'

import { useEffect, useRef, useState, type RefObject } from 'react'

/**
 * 60fps 平滑行内进度驱动：
 * - 直接向舞台容器写入 `--line-progress`（0%–100%）与 `--line-progress-unit`（0–1），
 *   让扫光、漂移、镜头缓动以真 60fps 运行且零 React 重渲染。
 * - 同时在离散分段步进（如逐词/逐块索引）变化时才触发极轻量 state 更新。
 */
export function useSmoothLineProgress(
  containerRef: RefObject<HTMLElement | null>,
  audioTime: number,
  lineStart: number,
  lineEnd: number,
  isPlaying: boolean,
  hasActiveLine: boolean,
  stepCount = 0,
) {
  const [stepIndex, setStepIndex] = useState(0)
  const anchorRef = useRef({ audioTime, perfNow: 0 })
  const stepIndexRef = useRef(0)

  useEffect(() => {
    anchorRef.current = { audioTime, perfNow: performance.now() }
  }, [audioTime])

  useEffect(() => {
    const span = Math.max(0.15, lineEnd - lineStart)
    const reduceMotion =
      typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const applyProgress = (now: number) => {
      const elapsed = isPlaying ? Math.max(0, (now - anchorRef.current.perfNow) / 1000) : 0
      const smoothTime = anchorRef.current.audioTime + Math.min(elapsed, 0.45)
      const unit = hasActiveLine ? Math.max(0, Math.min(1, (smoothTime - lineStart) / span)) : 0

      const el = containerRef.current
      if (el) {
        el.style.setProperty('--line-progress', `${(unit * 100).toFixed(2)}%`)
        el.style.setProperty('--line-progress-unit', unit.toFixed(4))
      }

      if (stepCount > 0) {
        const nextStep = Math.min(stepCount - 1, Math.floor(unit * stepCount))
        if (nextStep !== stepIndexRef.current) {
          stepIndexRef.current = nextStep
          setStepIndex(nextStep)
        }
      }
    }

    let rafId = 0
    const tick = (now: number) => {
      applyProgress(now)
      if (isPlaying && !reduceMotion && !document.hidden) {
        rafId = window.requestAnimationFrame(tick)
      }
    }

    applyProgress(performance.now())
    if (isPlaying && !reduceMotion) {
      rafId = window.requestAnimationFrame(tick)
    }

    const onVisibility = () => {
      window.cancelAnimationFrame(rafId)
      if (!document.hidden) {
        applyProgress(performance.now())
        if (isPlaying && !reduceMotion) {
          rafId = window.requestAnimationFrame(tick)
        }
      }
    }

    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      window.cancelAnimationFrame(rafId)
    }
  }, [containerRef, lineStart, lineEnd, isPlaying, hasActiveLine, stepCount])

  return stepIndex
}
