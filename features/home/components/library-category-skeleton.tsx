import { Skeleton } from '@/components/ui/skeleton'

export function LibraryCategorySkeleton() {
  return (
    <div aria-hidden="true" className="flex min-w-0 gap-1 overflow-hidden p-2 md:flex-col">
      {Array.from({ length: 8 }, (_, index) => (
        <div
          key={index}
          className="flex h-9 w-28 shrink-0 items-center gap-2 px-3 md:w-full md:max-w-56"
        >
          <Skeleton className="size-4 shrink-0" />
          <Skeleton className={index % 2 ? 'h-4 w-1/2' : 'h-4 w-2/3'} />
          <Skeleton className="ml-auto size-4" />
        </div>
      ))}
    </div>
  )
}
