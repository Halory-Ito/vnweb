'use client'
import { enterCards, fadeCards } from '@/lib/content-entrance'

import type { ReactNode } from 'react'

export const GAME_GRID_CLASS =
  'grid min-w-0 gap-2.5 @min-[36rem]/library:gap-4 grid-cols-[repeat(auto-fill,minmax(min(100%,clamp(8rem,22cqw,9.5rem)),1fr))]'
export default function GameHomeGrid({
  children,
  folders,
  loading,
}: {
  children: ReactNode
  folders?: boolean
  loading?: boolean
}) {
  return (
    <div
      ref={loading ? undefined : folders ? enterCards : fadeCards}
      className={
        folders
          ? 'grid min-w-0 grid-cols-[repeat(auto-fill,minmax(min(100%,clamp(8rem,30cqw,12rem)),1fr))] gap-2.5 @min-[36rem]/library:gap-4'
          : GAME_GRID_CLASS
      }
    >
      {children}
    </div>
  )
}
