'use client'

import { GameGridSkeleton } from './game-grid-skeleton'
import GameHomeGrid from './game-home-grid'
import { LoadingRows } from '@/components/ui/loading'
import { Skeleton } from '@/components/ui/skeleton'

function FolderGridSkeleton() {
  return (
    <GameHomeGrid folders loading>
      {Array.from({ length: 9 }, (_, i) => (
        <div key={i} className="min-w-0 pt-2">
          <div className="space-y-2 rounded-xl border border-transparent p-2 sm:p-2.5">
            <Skeleton className="aspect-video w-full" />
            <Skeleton className="h-5 w-2/3" />
          </div>
        </div>
      ))}
    </GameHomeGrid>
  )
}

export function GroupedSkeleton({ sections }: { sections: boolean }) {
  return (
    <section className="space-y-3">
      <Skeleton className="h-6 w-24" />
      {sections ? <GameGridSkeleton /> : <FolderGridSkeleton />}
    </section>
  )
}

// Before hydration, the head script selects the saved layout without reading storage in render.
export default function GameHomeSkeleton() {
  return (
    <div
      role="status"
      aria-label="正在加载游戏库"
      className="@container/library max-h-[100cqh] w-full min-w-0 overflow-hidden p-3 sm:p-4"
    >
      <div className="hidden [html[data-initial-view=list]_&]:block">
        <Skeleton className="mx-2 mb-1 h-9 sm:w-72" />
        <LoadingRows className="p-3" count={8} />
      </div>
      <div className="flex flex-col gap-3 [html[data-initial-view=list]_&]:hidden">
        <div className="hidden space-y-6 sm:space-y-8 [html[data-initial-view=folders]_&]:block [html[data-initial-view=sections]_&]:block">
          <Skeleton className="h-9 w-full sm:max-w-72" />
          <Skeleton className="h-6 w-24" />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 [html[data-initial-view=folders]_&]:hidden [html[data-initial-view=grid]_&]:p-3 [html[data-initial-view=sections]_&]:hidden">
          <Skeleton className="h-7 w-40" />
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <Skeleton className="h-9 min-w-44 flex-1 sm:w-56 sm:flex-none" />
            <Skeleton className="h-9 w-20" />
            <Skeleton className="h-9 w-20" />
          </div>
        </div>
        <div className="hidden [html[data-initial-view=folders]_&]:block">
          <FolderGridSkeleton />
        </div>
        <div className="[html[data-initial-view=folders]_&]:hidden">
          <GameGridSkeleton />
        </div>
      </div>
    </div>
  )
}
