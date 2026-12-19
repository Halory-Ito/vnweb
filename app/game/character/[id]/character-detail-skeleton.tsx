import { Skeleton } from '@/components/ui/skeleton'

export default function CharacterDetailSkeleton() {
  return (
    <div className="mx-auto max-h-[100cqh] w-full overflow-y-auto p-4 pt-3 sm:pt-4 md:px-6">
      <div className="mb-4">
        <Skeleton className="h-9 w-20" />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
        <div className="rounded-md border p-3">
          <Skeleton className="min-h-96 w-full rounded-md" />
        </div>
        <div className="space-y-4">
          <div className="space-y-2 rounded-md border p-4">
            <Skeleton className="h-8 w-56" />
            <Skeleton className="h-4 w-36" />
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-16 w-full" />
            ))}
          </div>
          <div className="space-y-3 rounded-md border p-4">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
          </div>
        </div>
      </div>
    </div>
  )
}
