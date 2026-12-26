'use client'

import { useVirtualizer } from '@tanstack/react-virtual'
import { useLayoutEffect, useRef, useState } from 'react'

import { GameSidebarItem } from './game-sidebar-item'
import { findVerticalScrollParent } from '@/hooks/use-grid-window'

import type { GameSidebarItemProps } from '@/types/game'

const VIRTUALIZE_THRESHOLD = 30
const ESTIMATED_ITEM_HEIGHT = 44
const ITEM_GAP = 8

type GameSidebarVirtualListProps = {
  items: GameSidebarItemProps[]
  activeGameId?: string
  ctrlPressed: boolean
}

export function GameSidebarVirtualList({
  items,
  activeGameId,
  ctrlPressed,
}: GameSidebarVirtualListProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [scrollState, setScrollState] = useState<{
    element: HTMLElement | null
    margin: number
  }>({ element: null, margin: 0 })

  const shouldVirtualize = items.length >= VIRTUALIZE_THRESHOLD

  useLayoutEffect(() => {
    if (!shouldVirtualize) return
    const container = containerRef.current
    if (!container) return
    const scrollElement = findVerticalScrollParent(container)
    if (!scrollElement) return

    const measure = () => {
      const margin = Math.max(
        0,
        Math.round(
          container.getBoundingClientRect().top -
            scrollElement.getBoundingClientRect().top +
            scrollElement.scrollTop,
        ),
      )
      setScrollState((prev) =>
        prev.element === scrollElement && prev.margin === margin
          ? prev
          : { element: scrollElement, margin },
      )
    }

    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(container)
    observer.observe(scrollElement)
    return () => observer.disconnect()
  }, [shouldVirtualize])

  const virtualizer = useVirtualizer({
    count: shouldVirtualize && scrollState.element ? items.length : 0,
    getScrollElement: () => scrollState.element,
    estimateSize: () => ESTIMATED_ITEM_HEIGHT,
    overscan: 6,
    scrollMargin: scrollState.margin,
    gap: ITEM_GAP,
  })

  if (!shouldVirtualize) {
    return (
      <div className="min-w-0 space-y-2">
        {items.map((subItem) => (
          <GameSidebarItem
            key={subItem.id}
            {...subItem}
            isActive={subItem.id === activeGameId}
            ctrlPressed={ctrlPressed}
          />
        ))}
      </div>
    )
  }

  const virtualItems = scrollState.element ? virtualizer.getVirtualItems() : []

  return (
    <div ref={containerRef} className="relative min-w-0">
      {scrollState.element ? (
        <div className="relative w-full" style={{ height: virtualizer.getTotalSize() }}>
          {virtualItems.map((virtualItem) => {
            const subItem = items[virtualItem.index]
            if (!subItem) return null
            return (
              <div
                key={subItem.id}
                data-index={virtualItem.index}
                ref={virtualizer.measureElement}
                className="absolute top-0 left-0 w-full min-w-0"
                style={{
                  transform: `translateY(${virtualItem.start - virtualizer.options.scrollMargin}px)`,
                }}
              >
                <GameSidebarItem
                  {...subItem}
                  isActive={subItem.id === activeGameId}
                  ctrlPressed={ctrlPressed}
                />
              </div>
            )
          })}
        </div>
      ) : (
        <div className="min-w-0 space-y-2">
          {items.slice(0, VIRTUALIZE_THRESHOLD).map((subItem) => (
            <GameSidebarItem
              key={subItem.id}
              {...subItem}
              isActive={subItem.id === activeGameId}
              ctrlPressed={ctrlPressed}
            />
          ))}
        </div>
      )}
    </div>
  )
}
