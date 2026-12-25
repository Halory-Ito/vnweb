import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { SkeletonTransition } from '@/components/ui/skeleton-transition'

import type { LucideIcon } from 'lucide-react'

type AreaHeader = {
  icon: LucideIcon
  title: string
  count: number | undefined
}

export default function AreaHeader({ icon: Icon, title, count }: AreaHeader) {
  return (
    <div className="flex min-w-0 items-center gap-2">
      <Icon size={24} className="shrink-0" />
      <div className="flex min-w-0 items-center gap-2">
        <div className="truncate text-lg font-bold">{title}</div>
        <div>
          <SkeletonTransition loading={count === undefined}>
            {count === undefined ? (
              <Skeleton className="h-5 w-14" />
            ) : (
              <Badge variant="outline" className="m-0">
                共 {count} 项
              </Badge>
            )}
          </SkeletonTransition>
        </div>
      </div>
    </div>
  )
}
