import { Skeleton } from '@/components/ui/skeleton'

export const PV_GRID_CLASS =
  'grid min-w-0 grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4'

export function PvGridSkeleton() {
  return (
    <div className={PV_GRID_CLASS} aria-label="正在加载 PV">
      {Array.from({ length: 6 }, (_, index) => (
        <Skeleton key={index} className="overflow-hidden rounded-xl border border-transparent">
          <div className="aspect-video" />
          <div className="space-y-2 p-3">
            <div className="h-4 w-3/4 rounded" />
            <div className="h-3 w-1/2 rounded" />
          </div>
        </Skeleton>
      ))}
    </div>
  )
}
