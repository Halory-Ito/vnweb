'use client'

import { Pagination } from '@/components/custom-pagination'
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
    <div className="motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 max-h-[100cqh] w-full space-y-5 overflow-x-hidden overflow-y-auto p-4 motion-safe:duration-200 motion-safe:ease-out sm:p-5">
      <CharacterFoldersToolbar
        keywordInput={folders.keywordInput}
        sort={folders.sort}
        isEditMode={folders.isEditMode}
        isRefetching={folders.isRefetching}
        onKeywordChange={folders.setKeywordInput}
        onSortChange={folders.setSort}
        onEditModeChange={folders.setIsEditMode}
        onImport={() => folders.setImportDialogOpen(true)}
        onRefresh={folders.refetch}
      />

      <CharacterFoldersGrid
        items={folders.items}
        pageOffset={(folders.page - 1) * folders.pageSize}
        isEditMode={folders.isEditMode}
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

      {folders.total > 0 ? (
        <Pagination
          page={folders.page}
          pageSize={folders.pageSize}
          total={folders.total}
          totalPages={folders.totalPages}
          itemUnit="个"
          itemName="游戏文件夹"
          pageSizeOptions={['8', '12', '16', '24', '48']}
          onPageChange={folders.setPage}
          onPageSizeChange={folders.setPageSize}
        />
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
