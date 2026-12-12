'use client'

import { AlertCircleIcon, DownloadIcon, Loader2Icon, PlusIcon } from 'lucide-react'
import { useMemo } from 'react'

import { CharacterManageCard } from './character-manage-card'
import { Button } from '@/components/ui/button'
import { EmptyArtwork } from '@/components/ui/empty-artwork'
import { Skeleton } from '@/components/ui/skeleton'
import { WindowedGrid } from '@/components/windowed-grid'

import type { CharacterRecord } from '@/types/character'

type CharacterManageGridProps = {
  characters: CharacterRecord[]
  isEditMode: boolean
  isLoading: boolean
  isRefetching: boolean
  isError: boolean
  errorMessage: string
  hasSearchKeyword: boolean
  selectionMode: boolean
  selectedIds: number[]
  onRetry: () => void
  onCreate: () => void
  onSync: () => void
  onView: (character: CharacterRecord) => void
  onEdit: (character: CharacterRecord) => void
  onDelete: (character: CharacterRecord) => void
  onToggleSelect: (id: number) => void
}

const GRID_CLASS =
  'grid min-w-0 grid-cols-[repeat(auto-fill,minmax(min(100%,144px),1fr))] gap-3 sm:gap-4'

export function CharacterManageGrid({
  characters,
  isEditMode,
  isLoading,
  isRefetching,
  isError,
  errorMessage,
  hasSearchKeyword,
  selectionMode,
  selectedIds,
  onRetry,
  onCreate,
  onSync,
  onView,
  onEdit,
  onDelete,
  onToggleSelect,
}: CharacterManageGridProps) {
  const selected = useMemo(() => new Set(selectedIds), [selectedIds])
  if (isLoading) {
    return (
      <div className={GRID_CLASS} aria-label="正在加载角色列表">
        {Array.from({ length: 10 }, (_, index) => (
          <Skeleton key={index} className="aspect-3/4 w-full rounded-xl" />
        ))}
      </div>
    )
  }

  if (isError && !characters.length) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-10 text-center">
        <div className="border-destructive/30 bg-destructive/10 text-destructive flex size-12 items-center justify-center rounded-full border">
          <AlertCircleIcon className="size-6" />
        </div>
        <p className="text-sm font-medium">{errorMessage || '加载角色列表失败'}</p>
        <Button type="button" variant="outline" onClick={onRetry}>
          重新加载
        </Button>
      </div>
    )
  }

  if (!characters.length) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-12 text-center">
        <EmptyArtwork />
        <p className="text-sm font-medium">
          {hasSearchKeyword ? '未找到匹配的角色' : '当前游戏还没有角色数据'}
        </p>
        {!hasSearchKeyword ? (
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <Button type="button" variant="outline" size="sm" onClick={onSync}>
              <DownloadIcon />
              同步角色
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={onCreate}>
              <PlusIcon />
              新增角色
            </Button>
          </div>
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

      <WindowedGrid className={GRID_CLASS} items={characters}>
        {(character) => (
          <CharacterManageCard
            key={character.id}
            character={character}
            isEditMode={isEditMode}
            selectionMode={selectionMode}
            isSelected={selected.has(character.id)}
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
