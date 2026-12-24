'use client'
import { useRef, type PointerEvent } from 'react'

import type { useCapturePointer } from './use-capture-pointer'
import type { useImageViewer } from '@/hooks/use-image-viewer'

type Touch = PointerEvent<HTMLDivElement>
type Point = { x: number; y: number }
type Pinch = { center: Point; distance: number; zoom: number; offset: Point }

export function useCaptureGestures(
  viewer: ReturnType<typeof useImageViewer>,
  pointer: ReturnType<typeof useCapturePointer>,
) {
  const touches = useRef(new Map<number, Point>())
  const pinch = useRef<Pinch | null>(null)
  const controlling = useRef(false)

  function measure() {
    const [a, b] = Array.from(touches.current.values())
    return {
      center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
      distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
    }
  }
  function position(e: Touch) {
    const rect = e.currentTarget.getBoundingClientRect()
    return { x: e.clientX - rect.left - rect.width / 2, y: e.clientY - rect.top - rect.height / 2 }
  }
  function down(e: Touch) {
    if (!viewer.ready) return
    e.currentTarget.setPointerCapture(e.pointerId)
    touches.current.set(e.pointerId, position(e))
    if (touches.current.size === 1) {
      controlling.current = pointer.enabled
      if (controlling.current) pointer.handlers.onPointerDown(e)
      else viewer.handlePointerDown(e)
    } else if (touches.current.size === 2) {
      pointer.handlers.onPointerCancel()
      pinch.current = { ...measure(), zoom: viewer.zoom, offset: viewer.offset }
    }
  }
  function move(e: Touch) {
    if (!touches.current.has(e.pointerId)) return
    const start = pinch.current
    if (!start) {
      if (controlling.current) {
        if (pointer.enabled) pointer.handlers.onPointerMove(e)
      } else viewer.handlePointerMove(e)
      return
    }
    touches.current.set(e.pointerId, position(e))
    if (touches.current.size !== 2) return
    const { center, distance } = measure()
    const ratio = distance / start.distance
    viewer.setPinchView(start.zoom * ratio, {
      x: center.x - (start.center.x - start.offset.x) * ratio,
      y: center.y - (start.center.y - start.offset.y) * ratio,
    })
  }
  function end(e: Touch) {
    if (!touches.current.delete(e.pointerId)) return
    viewer.handlePointerEnd(e)
    // Suppress the remaining finger until the entire gesture ends.
    if (!pinch.current && controlling.current && pointer.enabled && e.type === 'pointerup')
      pointer.handlers.onPointerUp(e)
    else pointer.handlers.onPointerCancel()
    if (touches.current.size === 0) pinch.current = null
  }
  return {
    onPointerDown: down,
    onPointerMove: move,
    onPointerUp: end,
    onPointerCancel: end,
    onLostPointerCapture: end,
    onContextMenu: pointer.handlers.onContextMenu,
  }
}
