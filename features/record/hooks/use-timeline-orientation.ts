import { useEffect, useLayoutEffect, useRef, useState } from 'react'

import type { KeyboardEvent } from 'react'

const DAY_SELECTOR = '[data-activity-date]'
const DAY_EVENTS_SELECTOR = '[data-activity-events]'
const SCROLL_TOLERANCE = 1
const NO_SCROLL_EDGES = { before: false, after: false }

function getLeadingDay(viewport: HTMLDivElement, horizontal: boolean) {
  const bounds = viewport.getBoundingClientRect()
  const days = viewport.querySelectorAll<HTMLElement>(DAY_SELECTOR)
  return Array.from(days).find((day) => {
    const rect = day.getBoundingClientRect()
    return horizontal ? rect.right > bounds.left + 2 : rect.bottom > bounds.top + 2
  })
}

function scrollToDay(viewport: HTMLDivElement, day: HTMLElement, horizontal: boolean) {
  const bounds = viewport.getBoundingClientRect()
  const rect = day.getBoundingClientRect()
  viewport.scrollTo({
    left: horizontal ? viewport.scrollLeft + rect.left - bounds.left : 0,
    top: horizontal ? 0 : viewport.scrollTop + rect.top - bounds.top,
    behavior: 'instant',
  })
}

function forwardVerticalWheel(event: WheelEvent, viewport: HTMLDivElement) {
  if (
    event.ctrlKey ||
    event.shiftKey ||
    event.defaultPrevented ||
    Math.abs(event.deltaY) <= Math.abs(event.deltaX)
  )
    return

  const column =
    event.target instanceof Element ? event.target.closest<HTMLElement>(DAY_EVENTS_SELECTOR) : null
  if (column) {
    const canScrollDown =
      column.scrollTop + column.clientHeight < column.scrollHeight - SCROLL_TOLERANCE
    if (event.deltaY > 0 ? canScrollDown : column.scrollTop > SCROLL_TOLERANCE) return
  }

  const scale =
    event.deltaMode === WheelEvent.DOM_DELTA_LINE
      ? 16
      : event.deltaMode === WheelEvent.DOM_DELTA_PAGE
        ? viewport.clientWidth
        : 1
  const max = viewport.scrollWidth - viewport.clientWidth
  const next = Math.min(max, Math.max(0, viewport.scrollLeft + event.deltaY * scale))
  if (max <= 0 || next === viewport.scrollLeft) return

  if (event.cancelable) event.preventDefault()
  viewport.scrollLeft = next
}

export function useTimelineOrientation(hasRecords: boolean, filterKey: string) {
  const [orientation, setOrientation] = useState<'vertical' | 'horizontal'>('vertical')
  const horizontal = orientation === 'horizontal'
  const viewportRef = useRef<HTMLDivElement>(null)
  const dateToRestore = useRef<string | undefined>(undefined)
  const [scrollEdges, setScrollEdges] = useState(NO_SCROLL_EDGES)

  function changeOrientation(value: string) {
    if ((value !== 'vertical' && value !== 'horizontal') || value === orientation) return
    const viewport = viewportRef.current
    dateToRestore.current =
      (viewport && getLeadingDay(viewport, horizontal)?.dataset.activityDate) || undefined
    setOrientation(value)
  }

  useLayoutEffect(() => {
    const viewport = viewportRef.current
    const date = dateToRestore.current
    dateToRestore.current = undefined
    if (!viewport || !date) return

    const next = viewport.querySelector<HTMLElement>(`[data-activity-date="${date}"]`)
    if (next) scrollToDay(viewport, next, horizontal)
  }, [horizontal])

  useLayoutEffect(() => {
    const viewport = viewportRef.current
    dateToRestore.current = undefined
    if (!viewport) return

    viewport.scrollTo({ left: 0, top: 0, behavior: 'instant' })
    for (const column of viewport.querySelectorAll<HTMLElement>(DAY_EVENTS_SELECTOR)) {
      if (column.scrollTop !== 0) column.scrollTop = 0
    }
  }, [filterKey])

  useEffect(() => {
    const viewport = viewportRef.current
    if (!horizontal || !hasRecords || !viewport) return

    const updateEdges = () => {
      const before = viewport.scrollLeft > SCROLL_TOLERANCE
      const after =
        viewport.scrollLeft + viewport.clientWidth < viewport.scrollWidth - SCROLL_TOLERANCE
      setScrollEdges((current) =>
        current.before === before && current.after === after ? current : { before, after },
      )
    }
    const onWheel = (event: WheelEvent) => forwardVerticalWheel(event, viewport)
    const resizeObserver = new ResizeObserver(updateEdges)
    resizeObserver.observe(viewport)
    if (viewport.firstElementChild) resizeObserver.observe(viewport.firstElementChild)
    viewport.addEventListener('wheel', onWheel, { passive: false })
    viewport.addEventListener('scroll', updateEdges, { passive: true })
    updateEdges()

    return () => {
      resizeObserver.disconnect()
      viewport.removeEventListener('wheel', onWheel)
      viewport.removeEventListener('scroll', updateEdges)
    }
  }, [hasRecords, horizontal])

  function scrollByDay(direction: 'left' | 'right') {
    const viewport = viewportRef.current
    if (!horizontal || !viewport) return

    const current = getLeadingDay(viewport, true)
    if (!current) return
    const offset = viewport.getBoundingClientRect().left - current.getBoundingClientRect().left
    const next =
      direction === 'right'
        ? current.nextElementSibling
        : offset > SCROLL_TOLERANCE
          ? current
          : current.previousElementSibling
    if (next instanceof HTMLElement) scrollToDay(viewport, next, true)
  }

  function handleViewportKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (
      !horizontal ||
      event.target !== event.currentTarget ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    )
      return
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return

    event.preventDefault()
    scrollByDay(event.key === 'ArrowLeft' ? 'left' : 'right')
  }

  return {
    orientation,
    changeOrientation,
    viewportRef,
    handleViewportKeyDown,
    scrollByDay,
    scrollEdges: hasRecords ? scrollEdges : NO_SCROLL_EDGES,
  }
}
