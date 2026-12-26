'use client'

import { useVirtualizer } from '@tanstack/react-virtual'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'

export function findVerticalScrollParent(node: HTMLElement | null): HTMLElement | null {
  for (let parent = node?.parentElement ?? null; parent; parent = parent.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(parent).overflowY)) return parent
  }
  return null
}

type GridMetrics = {
  columns: number
  rowGap: number
  scrollMargin: number
  scrollElement: HTMLElement | null
}

export type UseGridVirtualizerOptions = {
  count: number
  estimateRowHeight?: number
  overscan?: number
  hasNextPage?: boolean
  isFetchingNextPage?: boolean
  isFetchNextPageError?: boolean
  onEndReached?: () => void
}

export function useGridVirtualizer({
  count,
  estimateRowHeight = 260,
  overscan = 3,
  hasNextPage = false,
  isFetchingNextPage = false,
  isFetchNextPageError = false,
  onEndReached,
}: UseGridVirtualizerOptions) {
  const containerRef = useRef<HTMLDivElement>(null)
  const probeRef = useRef<HTMLDivElement>(null)
  const [metrics, setMetrics] = useState<GridMetrics>({
    columns: 0,
    rowGap: 0,
    scrollMargin: 0,
    scrollElement: null,
  })

  useLayoutEffect(() => {
    const container = containerRef.current
    const probe = probeRef.current
    if (!container || !probe) return

    const scrollElement = findVerticalScrollParent(container)

    const measure = () => {
      const style = getComputedStyle(probe)
      const template = style.gridTemplateColumns.trim()
      const columns =
        template && template !== 'none'
          ? Math.max(1, template.split(/\s+/).filter(Boolean).length)
          : 1
      const rowGap = parseFloat(style.rowGap) || 0
      const scrollMargin = scrollElement
        ? Math.max(
            0,
            Math.round(
              container.getBoundingClientRect().top -
                scrollElement.getBoundingClientRect().top +
                scrollElement.scrollTop,
            ),
          )
        : 0

      setMetrics((prev) =>
        prev.columns === columns &&
        prev.rowGap === rowGap &&
        prev.scrollMargin === scrollMargin &&
        prev.scrollElement === scrollElement
          ? prev
          : { columns, rowGap, scrollMargin, scrollElement },
      )
    }

    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(container)
    if (scrollElement) {
      observer.observe(scrollElement)
      if (scrollElement.firstElementChild && scrollElement.firstElementChild !== container) {
        observer.observe(scrollElement.firstElementChild)
      }
    }
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [])

  const ready = metrics.columns > 0 && metrics.scrollElement !== null
  const columns = Math.max(1, metrics.columns)
  const rowCount = ready ? Math.ceil(count / columns) : 0

  const virtualizer = useVirtualizer({
    count: rowCount,
    getScrollElement: () => metrics.scrollElement,
    estimateSize: () => estimateRowHeight,
    overscan,
    scrollMargin: metrics.scrollMargin,
    gap: metrics.rowGap,
  })

  useEffect(() => {
    if (!ready) return
    virtualizer.measure()
  }, [metrics.columns, metrics.rowGap, ready, virtualizer])

  const virtualRows = ready ? virtualizer.getVirtualItems() : []
  const lastVirtualRowIndex = virtualRows.at(-1)?.index ?? -1

  useEffect(() => {
    if (
      !ready ||
      !onEndReached ||
      !hasNextPage ||
      isFetchingNextPage ||
      isFetchNextPageError ||
      rowCount === 0
    ) {
      return
    }
    if (lastVirtualRowIndex >= rowCount - 2) {
      onEndReached()
    }
  }, [
    hasNextPage,
    isFetchNextPageError,
    isFetchingNextPage,
    lastVirtualRowIndex,
    onEndReached,
    ready,
    rowCount,
  ])

  return {
    containerRef,
    probeRef,
    ready,
    columns,
    virtualizer,
    virtualRows,
  }
}
