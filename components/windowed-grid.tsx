'use client'

import { useLayoutEffect, useRef } from 'react'

import { useGridVirtualizer } from '@/hooks/use-grid-window'
import { enterCards } from '@/lib/content-entrance'

import type { ReactNode } from 'react'

const SSR_FALLBACK_BATCH = 24

export function WindowedGrid<T>({
  items,
  onEnter = enterCards,
  className,
  children,
  windowClassName = '',
  estimateRowHeight = 260,
  overscan = 3,
  hasNextPage,
  isFetchingNextPage,
  isFetchNextPageError,
  onEndReached,
}: {
  onEnter?: typeof enterCards | null
  items: readonly T[]
  className: string
  children: (item: T, index: number) => ReactNode
  windowClassName?: string
  estimateRowHeight?: number
  overscan?: number
  hasNextPage?: boolean
  isFetchingNextPage?: boolean
  isFetchNextPageError?: boolean
  onEndReached?: () => void
}) {
  const { containerRef, probeRef, ready, columns, virtualizer, virtualRows } = useGridVirtualizer({
    count: items.length,
    estimateRowHeight,
    overscan,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    onEndReached,
  })
  const listRef = useRef<HTMLDivElement>(null)
  const initialEntrance = useRef(onEnter)
  const hasAnimated = useRef(false)

  useLayoutEffect(() => {
    if (!ready || hasAnimated.current || !listRef.current) return
    hasAnimated.current = true
    return initialEntrance.current?.(listRef.current)
  }, [ready])

  return (
    <div ref={containerRef} className="relative min-w-0">
      <div
        ref={probeRef}
        aria-hidden="true"
        className={className + ' pointer-events-none h-0 overflow-hidden'}
      />
      {ready ? (
        <div
          ref={listRef}
          className={windowClassName ? 'relative w-full ' + windowClassName : 'relative w-full'}
          style={{ height: virtualizer.getTotalSize() }}
        >
          {virtualRows.map((virtualRow) => {
            const startIndex = virtualRow.index * columns
            const rowItems = items.slice(startIndex, startIndex + columns)
            return (
              <div
                key={virtualRow.key}
                data-index={virtualRow.index}
                ref={virtualizer.measureElement}
                className={className + ' absolute top-0 left-0 w-full'}
                style={{
                  transform: `translateY(${virtualRow.start - virtualizer.options.scrollMargin}px)`,
                }}
              >
                {rowItems.map((item, offset) => children(item, startIndex + offset))}
              </div>
            )
          })}
        </div>
      ) : (
        <div className={className + (windowClassName ? ' ' + windowClassName : '')}>
          {items.slice(0, SSR_FALLBACK_BATCH).map((item, index) => children(item, index))}
        </div>
      )}
    </div>
  )
}
