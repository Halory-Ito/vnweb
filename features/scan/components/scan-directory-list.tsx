'use client'

import { useCharacterDownload } from '../hooks/use-character-download'
import { ScanDirectoryRow } from './scan-directory-row'
import { ScanSubdirs } from './scan-subdirs'
import { Button } from '@/components/ui/button'
import { Empty, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { SkeletonTransition } from '@/components/ui/skeleton-transition'

import type { ScannerItem } from '../types'

type ScanDirectoryListProps = {
  readyIds: Set<number>
  scanners: ScannerItem[]
  activeScanningIds: Set<number>
  isLoading: boolean
  isError: boolean
  errorMessage: string
  onRetry: () => void
  onAdd: () => void
  onStart: (id: number, paths?: string[], folder?: string) => void
  onStop: (id: number) => void
  activeId: number | null
  onSubdirs: (id: number | null) => void
  onEdit: (id: number) => void
  onDelete: (id: number) => void
}

export function ScanDirectoryList({
  scanners,
  readyIds,
  activeScanningIds,
  isLoading,
  isError,
  errorMessage,
  onRetry,
  onAdd,
  onStart,
  onStop,
  activeId,
  onSubdirs,
  onEdit,
  onDelete,
}: ScanDirectoryListProps) {
  const canDownload = useCharacterDownload()
  const active = scanners.find((item) => item.id === activeId)
  if (active && !isLoading && !isError) {
    return (
      <section
        aria-label="扫描目录"
        className="dark:border-input dark:bg-input/20 rounded-xl border p-4 sm:p-6"
      >
        <ScanSubdirs
          key={JSON.stringify([active.id, active.directory, active.scanMode, active.excludeDirs])}
          scanner={active}
          disabled={!readyIds.has(active.id) || activeScanningIds.size > 0}
          onBack={() => onSubdirs(null)}
          onStop={activeScanningIds.has(active.id) ? () => onStop(active.id) : undefined}
          onStart={onStart}
        />
      </section>
    )
  }
  return (
    <section
      aria-labelledby="scan-directory-list-title"
      className="dark:border-input dark:bg-input/20 space-y-4 rounded-xl border p-4 sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 id="scan-directory-list-title" className="text-base font-semibold">
          扫描目录列表
        </h2>
        <Button type="button" variant="outline" onClick={onAdd} className="w-full sm:w-auto">
          添加扫描目录
        </Button>
      </div>

      <SkeletonTransition loading={isLoading} hasEntrance={!isError && scanners.length > 0}>
        {isLoading ? (
          <div className="divide-border/60 divide-y">
            {Array.from({ length: 3 }).map((_, index) => (
              <div
                key={index}
                className="flex flex-col gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 flex-1 gap-3">
                  <Skeleton className="mt-0.5 size-9 shrink-0" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <Skeleton className="h-5 w-2/3 max-w-64" />
                    <div className="flex flex-wrap gap-1.5">
                      {['w-16', 'w-18', 'w-14', 'w-20'].map((width) => (
                        <Skeleton key={width} className={'h-5 ' + width} />
                      ))}
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <Skeleton className="h-6 w-16 rounded-full" />
                  <div className="flex gap-1">
                    {Array.from({ length: 4 }, (_, i) => (
                      <Skeleton key={i} className="size-8" />
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : isError ? (
          <div role="alert" className="flex flex-wrap items-center gap-3 py-4">
            <p className="text-destructive text-sm">{errorMessage || '加载扫描目录失败'}</p>
            <Button type="button" variant="outline" size="sm" onClick={onRetry}>
              重试
            </Button>
          </div>
        ) : scanners.length === 0 ? (
          <Empty className="py-8">
            <EmptyHeader>
              <EmptyTitle>暂无扫描目录</EmptyTitle>
            </EmptyHeader>
          </Empty>
        ) : (
          <div className="enter-list divide-border/60 divide-y">
            {scanners.map((item) => (
              <ScanDirectoryRow
                key={item.id}
                item={item}
                ready={readyIds.has(item.id)}
                canDownloadCharacters={canDownload(item.provider)}
                busy={activeScanningIds.size > 0}
                isScanning={activeScanningIds.has(item.id)}
                onStart={onStart}
                onStop={onStop}
                onSubdirs={onSubdirs}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))}
          </div>
        )}
      </SkeletonTransition>
    </section>
  )
}
