'use client'

import { useAtomValue } from 'jotai'
import { AlertCircleIcon, DownloadIcon, Loader2Icon } from 'lucide-react'

import { CharacterFolderCard } from './character-folder-card'
import { Button } from '@/components/ui/button'
import { EmptyArtwork } from '@/components/ui/empty-artwork'
import { Skeleton } from '@/components/ui/skeleton'
import { enterCards } from '@/lib/content-entrance'
import {
  folderPaletteAtom,
  folderPaletteModeAtom,
  getFolderPaletteColor,
} from '@/lib/settings/game-library-folder-colors'

import type { CharacterGameFolder } from '@/types/character'

type CharacterFoldersGridProps = {
  items: CharacterGameFolder[]
  pageOffset: number
  isEditMode: boolean
  isLoading: boolean
  isRefetching: boolean
  isError: boolean
  errorMessage: string
  hasActiveFilter: boolean
  onRetry: () => void
  onImport: () => void
  onSync: (folder: CharacterGameFolder) => void
  onClear: (folder: CharacterGameFolder) => void
}

const GRID_CLASS =
  'grid min-w-0 gap-3 sm:gap-4 grid-cols-[repeat(auto-fill,minmax(min(100%,clamp(9rem,28cqw,13rem)),1fr))]'

export function CharacterFoldersGrid({
  items,
  pageOffset,
  isEditMode,
  isLoading,
  isRefetching,
  isError,
  errorMessage,
  hasActiveFilter,
  onRetry,
  onImport,
  onSync,
  onClear,
}: CharacterFoldersGridProps) {
  const palette = useAtomValue(folderPaletteAtom)
  const paletteMode = useAtomValue(folderPaletteModeAtom)

  if (isLoading) {
    return (
      <div className={GRID_CLASS} aria-label="正在加载角色文件夹">
        {Array.from({ length: 12 }, (_, index) => (
          <div key={index} className="space-y-2 pt-2">
            <Skeleton className="aspect-video w-full rounded-xl" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        ))}
      </div>
    )
  }

  if (isError && !items.length) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-10 text-center">
        <div className="border-destructive/30 bg-destructive/10 text-destructive flex size-12 items-center justify-center rounded-full border">
          <AlertCircleIcon className="size-6" />
        </div>
        <p className="text-sm font-medium">{errorMessage || '加载角色文件夹失败'}</p>
        <Button type="button" variant="outline" onClick={onRetry}>
          重新加载
        </Button>
      </div>
    )
  }

  if (!items.length) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-12 text-center">
        <EmptyArtwork />
        <p className="text-sm font-medium">
          {hasActiveFilter ? '没有匹配的游戏或角色文件夹' : '暂无已绑定角色的游戏'}
        </p>
        {!hasActiveFilter ? (
          <Button type="button" variant="outline" size="sm" onClick={onImport}>
            <DownloadIcon />
            导入角色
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

      <div ref={enterCards} className={GRID_CLASS}>
        {items.map((folder, index) => (
          <CharacterFolderCard
            key={folder.gameId}
            folder={folder}
            isEditMode={isEditMode}
            paletteColor={getFolderPaletteColor(
              palette,
              pageOffset + index,
              paletteMode,
              `/character/${folder.gameId}`,
            )}
            onSync={onSync}
            onClear={onClear}
          />
        ))}
      </div>
    </div>
  )
}
