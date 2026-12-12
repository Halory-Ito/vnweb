'use client'
import { useLayoutEffect, useRef } from 'react'

import { useGridWindow } from '@/hooks/use-grid-window'
import { enterCards } from '@/lib/content-entrance'

import type { ReactNode } from 'react'

export function WindowedGrid<T>({
  items,
  onEnter = enterCards,
  className,
  children,
  windowClassName = '',
}: {
  onEnter?: typeof enterCards | null
  items: readonly T[]
  className: string
  children: (item: T, index: number) => ReactNode
  windowClassName?: string
}) {
  const grid = useGridWindow(items.length)
  const ref = grid.ref
  const initialEntrance = useRef(onEnter)
  useLayoutEffect(() => initialEntrance.current?.(ref.current), [ref])
  return (
    <div
      ref={grid.ref}
      className={className + (grid.active ? ' ' + windowClassName : '')}
      style={grid.style}
    >
      {items.slice(grid.start, grid.end).map((item, i) => children(item, grid.start + i))}
    </div>
  )
}
