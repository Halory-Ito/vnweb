'use client'

import { Loader2Icon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { SkeletonTransition } from '@/components/ui/skeleton-transition'
import { CharacterBatchImportDialog } from '@/features/character/components/character-batch-import-dialog'
import { CharacterDeleteDialog } from '@/features/character/components/character-delete-dialog'
import { CharacterFoldersGrid } from '@/features/character/components/character-folders-grid'
import { CharacterFoldersToolbar } from '@/features/character/components/character-folders-toolbar'
import { CharacterSyncDialog } from '@/features/character/components/character-sync-dialog'
import { useCharacterFolders } from '@/features/character/hooks/use-character-folders'
import { getGameFolderTitle } from '@/features/character/lib/character-format'

export function CharacterFoldersView() {
  const folders = useCharacterFolders()

  const clearFolderTitle = folders.clearTarget
    ? getGameFolderTitle(folders.clearTarget.gameName, folders.clearTarget.gameNameCn)
    : null

  const syncFolderTitle = folders.syncTarget
    ? getGameFolderTitle(folders.syncTarget.gameName, folders.syncTarget.gameNameCn)
    : undefined

  return (
    <div className="manage-content @container max-h-[100cqh] w-full space-y-5 overflow-x-hidden overflow-y-auto p-4 pt-3 sm:p-5 sm:pt-4">
      <CharacterFoldersToolbar
        keywordInput={folders.keywordInput}
        sort={folders.sort}
        isRefetching={folders.isRefetching}
        onKeywordChange={folders.setKeywordInput}
        onSortChange={folders.setSort}
        onImport={() => folders.setImportDialogOpen(true)}
        onRefresh={folders.refetch}
      />

      <SkeletonTransition loading={folders.isLoading} hasEntrance>
        <CharacterFoldersGrid
          items={folders.items}
          pageOffset={0}
          isLoading={folders.isLoading}
          isRefetching={folders.isRefetching}
          isError={folders.isError}
          errorMessage={folders.errorMessage}
          hasActiveFilter={folders.hasActiveFilter}
          onRetry={folders.refetch}
          onImport={() => folders.setImportDialogOpen(true)}
          onSync={(folder) => folders.setSyncTarget(folder)}
          onClear={(folder) => folders.setClearTarget(folder)}
        />
      </SkeletonTransition>

      {folders.hasNextPage ? <div ref={folders.observeBottom} className="h-8" /> : null}

      {folders.isFetchingNextPage ? (
        <div role="status" className="flex justify-center py-2">
          <Loader2Icon className="size-4 animate-spin" />
          <span className="sr-only">正在加载更多角色文件夹</span>
        </div>
      ) : null}

      {folders.hasNextPage &&
      (folders.isFetchNextPageError || typeof IntersectionObserver === 'undefined') ? (
        <Button variant="outline" className="mx-auto flex" onClick={folders.loadMore}>
          {folders.isFetchNextPageError ? '重试加载' : '加载更多'}
        </Button>
      ) : null}

      <CharacterSyncDialog
        open={Boolean(folders.syncTarget)}
        gameId={folders.syncTarget?.gameId ?? null}
        gameTitle={syncFolderTitle}
        onClose={() => folders.setSyncTarget(null)}
        onSynced={() => folders.invalidateFolders(folders.syncTarget?.gameId)}
      />

      <CharacterBatchImportDialog
        open={folders.importDialogOpen}
        onClose={() => folders.setImportDialogOpen(false)}
        onCompleted={() => folders.invalidateFolders()}
      />

      <CharacterDeleteDialog
        clearFolderTitle={clearFolderTitle}
        isSubmitting={folders.isClearing}
        onClose={() => folders.setClearTarget(null)}
        onConfirm={() => void folders.confirmClearFolder()}
      />
    </div>
  )
}
