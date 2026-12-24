'use client'

import { useMutation, useQuery } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { useEffect, useRef, useState, type PointerEvent, type RefObject } from 'react'
import { toast } from 'sonner'

import { captureMouseApi, type MouseInput } from '../capture-api'
import { createPointerClicks } from '../lib/pointer-clicks'

const LONG_PRESS_MS = 550
type Point = { x: number; y: number }
type Touch = PointerEvent<HTMLDivElement>

export function useCapturePointer(
  token: string,
  image: RefObject<HTMLImageElement | null>,
  rotation: number,
) {
  const [clicks] = useState(createPointerClicks)
  const [paused, setPaused] = useState('')
  const status = useQuery({
    queryKey: ['capture', 'mouse', token],
    enabled: !!token && paused !== token,
    queryFn: async () => {
      try {
        await captureMouseApi(token, { action: 'check', x: 0, y: 0 })
        return true
      } catch {
        return false
      }
    },
    refetchInterval: 2000,
    gcTime: 0,
  })
  const enabled = !!token && paused !== token && status.data === true
  const stroke = useRef<{
    id: number
    start: Point
    time: number
    moved: boolean
    button: number
    timer?: ReturnType<typeof setTimeout>
  } | null>(null)
  const pending = useRef<MouseInput[]>([])
  const running = useRef(false)
  const request = useMutation({
    mutationFn: (data: MouseInput) => captureMouseApi(token, data),
    networkMode: 'always',
    retry: false,
    gcTime: 0,
  })

  function cancelStroke() {
    clearTimeout(stroke.current?.timer)
    stroke.current = null
  }
  useEffect(() => {
    const cancel = () => {
      clicks.cancel()
      cancelStroke()
    }
    window.addEventListener('blur', cancel)
    document.addEventListener('visibilitychange', cancel)
    return () => {
      cancel()
      window.removeEventListener('blur', cancel)
      document.removeEventListener('visibilitychange', cancel)
    }
  }, [token, enabled, rotation, clicks])

  function stop() {
    clicks.cancel()
    setPaused(token)
    cancelStroke()
    pending.current = []
  }
  async function send(input: MouseInput) {
    const queue = pending.current
    if (input.action === 'move' && queue.at(-1)?.action === 'move') queue.pop()
    queue.push(input)
    if (running.current) return
    running.current = true
    try {
      while (queue === pending.current && queue.length) {
        const next = queue.shift()!
        await request.mutateAsync(next)
        if (next.action === 'check' && queue === pending.current) {
          setPaused('')
          void status.refetch()
        }
      }
    } catch (error) {
      if (queue !== pending.current) return
      clicks.cancel()
      cancelStroke()
      pending.current = []
      setPaused('')
      void status.refetch()
      const reason = isAxiosError(error) ? error.response?.data?.error : null
      toast.error(reason || '鼠标连接中断，正在自动重连', { id: 'capture-pointer' })
    } finally {
      running.current = false
    }
  }
  function point(e: Touch) {
    const rect = image.current?.getBoundingClientRect()
    if (!rect?.width || !rect.height) return null
    const x = (e.clientX - rect.left) / rect.width
    const y = (e.clientY - rect.top) / rect.height
    if (x < 0 || x > 1 || y < 0 || y > 1) return null
    switch (((rotation % 360) + 360) % 360) {
      case 90:
        return { x: y, y: 1 - x }
      case 180:
        return { x: 1 - x, y: 1 - y }
      case 270:
        return { x: 1 - y, y: x }
      default:
        return { x, y }
    }
  }
  function down(e: Touch) {
    const pos = point(e)
    if (!e.isPrimary || !pos || (e.button !== 0 && e.button !== 2)) return
    cancelStroke()
    e.currentTarget.setPointerCapture(e.pointerId)
    stroke.current = {
      id: e.pointerId,
      start: { x: e.clientX, y: e.clientY },
      time: e.timeStamp,
      moved: false,
      button: e.button,
    }
    if (e.pointerType === 'touch') {
      const current = stroke.current
      current.timer = setTimeout(() => {
        if (stroke.current !== current || current.moved) return
        stroke.current = null
        clicks.flush()
        void send({ ...pos, action: 'right' })
      }, LONG_PRESS_MS)
    }
  }
  function update(e: Touch, end = false) {
    const s = stroke.current
    if (!s || s.id !== e.pointerId) return
    if (end) cancelStroke()
    const pos = point(e)
    if (!pos || Math.hypot(e.clientX - s.start.x, e.clientY - s.start.y) > 7) {
      clearTimeout(s.timer)
      s.moved = true
    }
    if (!pos) return
    if (s.moved) {
      clicks.flush()
      void send({ ...pos, action: 'move' })
    } else if (end) {
      if (s.button === 2 || (e.pointerType === 'touch' && e.timeStamp - s.time >= LONG_PRESS_MS)) {
        clicks.flush()
        void send({ ...pos, action: 'right' })
      } else clicks.click(pos, e, send)
    }
  }
  return {
    enabled,
    stop,
    toggle: () => (enabled ? stop() : void send({ action: 'check', x: 0, y: 0 })),
    handlers: {
      onPointerDown: down,
      onPointerMove: (e: Touch) => update(e),
      onPointerUp: (e: Touch) => update(e, true),
      onPointerCancel: () => {
        clicks.cancel()
        cancelStroke()
      },
      onLostPointerCapture: cancelStroke,
      onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    },
  }
}
