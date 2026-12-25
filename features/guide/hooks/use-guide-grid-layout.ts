'use client'

import { useEffect, useRef, useState } from 'react'

const DEFAULT_COLUMN_COUNT = 5
export const GUIDE_LIST_PAGE_SIZE = 24

export function getResponsiveColumnCount(width: number): number {
  if (width >= 1360) return 8
  if (width >= 1100) return 6
  if (width >= 860) return 5
  if (width >= 640) return 4
  if (width >= 460) return 3
  return 2
}

export function useGuideGridLayout() {
  const containerRef = useRef<HTMLDivElement>(null)
  const [columnCount, setColumnCount] = useState(DEFAULT_COLUMN_COUNT)

  useEffect(() => {
    const element = containerRef.current
    if (!element) return

    const update = () => {
      const next = getResponsiveColumnCount(element.clientWidth)
      setColumnCount((prev) => (prev === next ? prev : next))
    }

    update()

    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return {
    containerRef,
    columnCount,
  }
}
