import { LoadingRows } from '@/components/ui/loading'
import { Skeleton } from '@/components/ui/skeleton'

export const ACHIEVEMENT_GRID_CLASS =
  'grid min-w-0 grid-cols-[repeat(auto-fill,minmax(min(100%,15rem),1fr))] gap-3 sm:gap-4'

export function AchievementsSkeleton() {
  return (
    <div className="flex flex-col gap-3" role="status" aria-label="正在加载 Steam 成就">
      <Skeleton className="h-24 w-full rounded-xl" />
      <div className={ACHIEVEMENT_GRID_CLASS}>
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-28 rounded-xl" />
        ))}
      </div>
    </div>
  )
}

export const CG_GRID_CLASS = 'grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'

export function CgSkeleton() {
  return (
    <div className={CG_GRID_CLASS} aria-label="正在加载 CG 列表">
      {Array.from({ length: 8 }, (_, index) => (
        <Skeleton key={index} className="aspect-video w-full rounded-xl" />
      ))}
    </div>
  )
}

export const CHARACTER_GRID_CLASS =
  'grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7'

export function CharactersSkeleton() {
  return (
    <div className={CHARACTER_GRID_CLASS} aria-label="正在加载角色列表">
      {Array.from({ length: 7 }, (_, index) => (
        <Skeleton key={index} className="aspect-9/16 w-full rounded-md" />
      ))}
    </div>
  )
}

export const SCREENSHOT_GRID_CLASS =
  'grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'

export function ScreenshotsSkeleton() {
  return (
    <div className="space-y-4" aria-label="正在加载截图列表">
      <Skeleton className="h-9 w-full rounded-lg" />
      <div className={SCREENSHOT_GRID_CLASS}>
        {Array.from({ length: 8 }, (_, index) => (
          <Skeleton key={index} className="aspect-video w-full rounded-xl" />
        ))}
      </div>
    </div>
  )
}

export function OSTSkeleton() {
  return (
    <div className="@container">
      <div className="grid grid-cols-2 gap-4 pt-2 pb-40 @lg:grid-cols-3 @2xl:grid-cols-4 @4xl:grid-cols-5">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="space-y-2 rounded-xl border p-2.5">
            <Skeleton className="aspect-square w-full rounded-lg" />
            <Skeleton className="mx-auto h-4 w-3/4" />
          </div>
        ))}
      </div>
    </div>
  )
}

export function QuoteSkeleton() {
  return (
    <div className="flex items-center justify-center py-12">
      <LoadingRows />
    </div>
  )
}

export const GRID_CLASS = 'grid gap-3 @lg:grid-cols-2 @3xl:grid-cols-3'

export function PilgrimageSkeleton() {
  return (
    <div className={GRID_CLASS} aria-label="正在加载巡礼数据" aria-busy="true">
      {[0, 1, 2].map((index) => (
        <Skeleton key={index} className="aspect-video w-full rounded-xl" />
      ))}
    </div>
  )
}

export function MemoryCardsSkeleton() {
  return (
    <div className="@container">
      <div className="grid grid-cols-1 gap-4 @lg:grid-cols-2 @4xl:grid-cols-3">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="overflow-hidden rounded-xl border">
            <Skeleton className="aspect-video w-full rounded-none" />
            <div className="space-y-2 px-3.5 py-3">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3 w-1/3" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
export function MemorySkeleton() {
  return (
    <div className="space-y-5 pt-2 pb-40">
      <Skeleton className="h-9 w-full sm:max-w-md" />
      <MemoryCardsSkeleton />
    </div>
  )
}
export function RecordChartSkeleton() {
  return (
    <div className="space-y-3 rounded-md border p-4">
      <Skeleton className="h-4 w-40" />
      <Skeleton className="h-72 w-full" />
    </div>
  )
}
export function RecordSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-9 w-full" />
      <Skeleton className="h-9 w-52" />
      <Skeleton className="h-5 w-44" />
      <RecordChartSkeleton />
    </div>
  )
}
export function PilgrimageTabSkeleton() {
  return (
    <div className="@container space-y-4">
      <Skeleton className="h-9 w-full" />
      <PilgrimageSkeleton />
    </div>
  )
}
