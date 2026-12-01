'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'

import { CG_GALLERY_NEIGHBOR_DISTANCE, getCgGalleryGap } from '@/features/cg/lib/cg-gallery-layout'

import type { CgRecord } from '@/types/cg'
import type { KeyboardEvent, PointerEvent, WheelEvent } from 'react'

const WHEEL_IDLE = 180
const STEP_THRESHOLD = 42
const DRAG_THRESHOLD = 8
const AUTOPLAY_INTERVAL_MS = 4000

type GalleryDrag = {
  pointerId: number
  startX: number
  stride: number
  anchor: number
  moved: boolean
}

function wrapIndex(index: number, count: number) {
  return ((index % count) + count) % count
}

export function useCgGallery(items: readonly CgRecord[], initialId: number) {
  const [selection, setSelection] = useState({ id: initialId, position: 0 })
  const [detailOpen, setDetailOpen] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [hovered, setHovered] = useState(false)
  const gesture = useRef<GalleryDrag | null>(null)
  const ignoreClick = useRef(false)
  const wheel = useRef({ lastTime: -Infinity, distance: 0, stepped: false })
  const count = items.length
  const canNavigate = count > 1
  const currentIndex = Math.max(
    0,
    items.findIndex((cg) => cg.id === selection.id),
  )
  const active = items[currentIndex]
  const detail = detailOpen ? active : null

  // Show at most 3 slides (center + 1 per side).
  // Even-sized galleries repeat the farthest slide so dragging works in both directions.
  const neighbors = Math.min(1, Math.floor(count / 2))
  const slides = Array.from({ length: neighbors * 2 + 1 }, (_, index) => {
    const offset = index - neighbors
    return {
      cg: items[wrapIndex(currentIndex + offset, count)],
      offset,
      position: selection.position + offset,
      duplicate: offset < 0 && -offset * 2 === count,
    }
  })

  const moveBy = useCallback(
    (offset: number) => {
      setSelection(({ id, position }) => {
        const index = Math.max(
          0,
          items.findIndex((cg) => cg.id === id),
        )
        return { id: items[wrapIndex(index + offset, count)].id, position: position + offset }
      })
    },
    [count, items],
  )

  useEffect(() => {
    if (!canNavigate || !playing || hovered) return
    const timer = window.setInterval(() => {
      if (!document.hidden && !gesture.current) moveBy(1)
    }, AUTOPLAY_INTERVAL_MS)
    return () => window.clearInterval(timer)
  }, [canNavigate, hovered, moveBy, playing])

  useEffect(() => {
    if (!playing) return
    const stopWhenHidden = () => {
      if (document.hidden) setPlaying(false)
    }
    document.addEventListener('visibilitychange', stopWhenHidden)
    return () => document.removeEventListener('visibilitychange', stopWhenHidden)
  }, [playing])

  function step(direction: -1 | 1) {
    if (!canNavigate || gesture.current?.moved) return
    setPlaying(false)
    moveBy(direction)
  }

  function openDetail() {
    setPlaying(false)
    setDetailOpen(true)
  }

  function selectSlide(offset: number, keyboardClick: boolean) {
    if (ignoreClick.current && !keyboardClick) return
    if (offset === 0) {
      openDetail()
      return
    }
    setPlaying(false)
    moveBy(offset)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (detail || !canNavigate || !event.currentTarget.contains(event.target as Node)) return
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    step(event.key === 'ArrowLeft' ? -1 : 1)
  }

  function handleWheel(event: WheelEvent<HTMLDivElement>) {
    if (detail || !canNavigate || gesture.current?.moved || event.ctrlKey) return
    const state = wheel.current
    if (event.timeStamp - state.lastTime > WHEEL_IDLE) {
      state.distance = 0
      state.stepped = false
    }
    state.lastTime = event.timeStamp
    if (state.stepped) return
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? STEP_THRESHOLD : 1
    state.distance += delta * unit
    if (Math.abs(state.distance) < STEP_THRESHOLD) return
    state.stepped = true
    step(state.distance > 0 ? 1 : -1)
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0) return
    ignoreClick.current = false
    if (!canNavigate) return
    const centerSlide = event.currentTarget.querySelector<HTMLElement>('[data-cg-center]')
    if (!centerSlide?.offsetWidth) return
    gesture.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      stride:
        centerSlide.offsetWidth * CG_GALLERY_NEIGHBOR_DISTANCE + getCgGalleryGap(window.innerWidth),
      anchor: 0,
      moved: false,
    }
  }

  function updateDrag(stage: HTMLDivElement, drag: GalleryDrag, clientX: number) {
    const position = (drag.startX - clientX) / drag.stride
    const anchor = Math.round(position)
    const steps = anchor - drag.anchor
    stage.style.setProperty('--cg-drag-progress', String(position - anchor))
    if (!steps) return

    drag.anchor = anchor
    // Recenter the rendered window and its fractional offset before the next paint.
    flushSync(() => moveBy(steps))
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const drag = gesture.current
    if (!drag || drag.pointerId !== event.pointerId) return
    const distance = event.clientX - drag.startX
    if (!drag.moved && Math.abs(distance) < DRAG_THRESHOLD) return
    const stage = event.currentTarget
    if (!drag.moved) {
      drag.moved = true
      ignoreClick.current = true
      stage.setPointerCapture(event.pointerId)
      stage.dataset.dragging = ''
      setPlaying(false)
    }
    updateDrag(stage, drag, event.clientX)
  }

  function handlePointerEnd(event: PointerEvent<HTMLDivElement>) {
    const drag = gesture.current
    if (!drag || drag.pointerId !== event.pointerId) return
    gesture.current = null
    const stage = event.currentTarget
    if (drag.moved && event.type === 'pointerup') updateDrag(stage, drag, event.clientX)
    delete stage.dataset.dragging
    stage.style.removeProperty('--cg-drag-progress')
  }

  return {
    active,
    count,
    currentIndex,
    canNavigate,
    slides,
    detail,
    playing,
    setPlaying,
    setHovered,
    step,
    openDetail,
    selectSlide,
    closeDetail: () => setDetailOpen(false),
    handleKeyDown,
    handleWheel,
    stageHandlers: {
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: handlePointerEnd,
      onPointerCancel: handlePointerEnd,
      onLostPointerCapture: (event: PointerEvent<HTMLDivElement>) => {
        if (event.target === event.currentTarget) handlePointerEnd(event)
      },
      onPointerLeave: (event: PointerEvent<HTMLDivElement>) => {
        if (!gesture.current?.moved) handlePointerEnd(event)
      },
    },
  }
}
