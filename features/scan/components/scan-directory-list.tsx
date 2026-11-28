'use client'

import { ScanDirectoryRow } from './scan-directory-row'
import { Button } from '@/components/ui/button'
import { Empty, EmptyContent, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'

import type { ScannerItem } from '../types'

type ScanDirectoryListProps = {
  scanners: ScannerItem[]
  activeScanningIds: Set<number>
  isLoading: boolean
  isError: boolean
  errorMessage: string
  onRetry: () => void
  onAdd: () => void
  onStart: (id: number) => void
  onStop: (id: number) => void
  onSubdirs: (id: number) => void
  onEdit: (id: number) => void
  onDelete: (id: number) => void
}

export function ScanDirectoryList({
  scanners,
  activeScanningIds,
  isLoading,
  isError,
  errorMessage,
  onRetry,
  onAdd,
  onStart,
  onStop,
  onSubdirs,
  onEdit,
  onDelete,
}: ScanDirectoryListProps) {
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

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-16 w-full rounded-lg" />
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
          <EmptyContent>
            <Button type="button" variant="outline" onClick={onAdd}>
              添加扫描目录
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <div className="divide-border/60 divide-y">
          {scanners.map((item) => (
            <ScanDirectoryRow
              key={item.id}
              item={item}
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
    </section>
  )
}
