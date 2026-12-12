import { Skeleton } from './skeleton'
import { Spinner } from './spinner'
import { cn } from '@/lib/utils'

import type { ReactNode } from 'react'

/** 让操作名称继续占位，避免等待时按钮宽度变化。 */
export function BusyLabel({ busy, children }: { busy?: boolean; children: ReactNode }) {
  if (!busy) return <>{children}</>
  return (
    <span className="relative inline-flex items-center justify-center">
      <span className="invisible inline-flex items-center gap-2" aria-hidden="true">
        {children}
      </span>
      <Spinner
        className="absolute"
        aria-label={typeof children === 'string' ? children + '中' : '处理中'}
      />
    </span>
  )
}

export function LoadingRows({
  count = 3,
  className,
  rowClassName,
}: {
  count?: number
  className?: string
  rowClassName?: string
}) {
  return (
    <div role="status" aria-label="加载中" className={cn('grid w-full gap-3', className)}>
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className={cn('h-9 w-full', rowClassName)} />
      ))}
    </div>
  )
}

export function DetailSkeleton() {
  return (
    <div role="status" aria-label="加载详情中" className="w-full space-y-6 py-4">
      <Skeleton className="h-8 w-2/5 max-w-72" />
      <Skeleton className="h-4 w-1/4" />
      <div className="space-y-3">
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-5 w-11/12" />
        <Skeleton className="h-5 w-3/4" />
      </div>
      <Skeleton className="h-24 w-full" />
    </div>
  )
}
