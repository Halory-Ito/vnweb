'use client'

import { AlertCircleIcon, DownloadIcon, Loader2Icon } from 'lucide-react'
import { useMemo } from 'react'

import { CgManageCard } from './cg-manage-card'
import { Button } from '@/components/ui/button'
import { EmptyArtwork } from '@/components/ui/empty-artwork'
import { Skeleton } from '@/components/ui/skeleton'
import { WindowedGrid } from '@/components/windowed-grid'

import type { CgRecord } from '@/types/cg'

type CgManageGridProps = {
  cgs: CgRecord[]
  isEditMode: boolean
  isLoading: boolean
  isRefetching: boolean
  isError: boolean
  errorMessage: string
  hasActiveFilter: boolean
  selectionMode: boolean
  selectedIds: number[]
  onRetry: () => void
  onImport: () => void
  onView: (cg: CgRecord) => void
  onEdit: (cg: CgRecord) => void
  onDelete: (cg: CgRecord) => void
  onToggleSelect: (id: number) => void
}

const GRID_CLASS =
  'grid min-w-0 grid-cols-[repeat(auto-fill,minmax(min(100%,220px),1fr))] gap-3 sm:gap-4'

export function CgManageGrid({
  cgs,
  isEditMode,
  isLoading,
  isRefetching,
  isError,
  errorMessage,
  hasActiveFilter,
  selectionMode,
  selectedIds,
  onRetry,
  onImport,
  onView,
  onEdit,
  onDelete,
  onToggleSelect,
}: CgManageGridProps) {
  const selected = useMemo(() => new Set(selectedIds), [selectedIds])
  if (isLoading) {
    return (
      <div className={GRID_CLASS} aria-label="正在加载 CG 列表">
        {Array.from({ length: 12 }, (_, index) => (
          <Skeleton key={index} className="aspect-video w-full rounded-xl" />
        ))}
      </div>
    )
  }

  if (isError && !cgs.length) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-10 text-center">
        <div className="border-destructive/30 bg-destructive/10 text-destructive flex size-12 items-center justify-center rounded-full border">
          <AlertCircleIcon className="size-6" />
        </div>
        <p className="text-sm font-medium">{errorMessage || '加载 CG 列表失败'}</p>
        <Button type="button" variant="outline" onClick={onRetry}>
          重新加载
        </Button>
      </div>
    )
  }

  if (!cgs.length) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-12 text-center">
        <EmptyArtwork />
        <p className="text-sm font-medium">
          {hasActiveFilter ? '未找到匹配的 CG 图片' : '当前游戏还没有 CG 数据'}
        </p>
        {!hasActiveFilter ? (
          <Button type="button" variant="outline" size="sm" onClick={onImport}>
            <DownloadIcon />
            导入 CG
          </Button>
        ) : null}
      </div>
    )
  }

  return (
    <div className="relative min-w-0">
      {isRefetching ? (
        <div className="bg-background/85 fixed right-5 bottom-5 z-20 flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs shadow-xs backdrop-blur-xs">
          <Loader2Icon className="size-3 animate-spin" />
          <span className="sr-only">更新中</span>
        </div>
      ) : null}

      <WindowedGrid className={GRID_CLASS} items={cgs}>
        {(cg) => (
          <CgManageCard
            key={cg.id}
            cg={cg}
            isEditMode={isEditMode}
            selectionMode={selectionMode}
            isSelected={selected.has(cg.id)}
            onView={onView}
            onEdit={onEdit}
            onDelete={onDelete}
            onToggleSelect={onToggleSelect}
          />
        )}
      </WindowedGrid>
    </div>
  )
}
