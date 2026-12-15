'use client'

import { Pagination } from '@/components/custom-pagination'
import { SkeletonTransition } from '@/components/ui/skeleton-transition'
import { CgDeleteDialog } from '@/features/cg/components/cg-delete-dialog'
import { CgFoldersGrid } from '@/features/cg/components/cg-folders-grid'
import { CgFoldersToolbar } from '@/features/cg/components/cg-folders-toolbar'
import { CgImportDialog } from '@/features/cg/components/cg-import-dialog'
import { useCgFolders } from '@/features/cg/hooks/use-cg-folders'
import { getCgGameTitle } from '@/features/cg/lib/cg-format'

export function CgFoldersView() {
  const folders = useCgFolders()

  const clearFolderTitle = folders.clearTarget
    ? getCgGameTitle(folders.clearTarget.gameName, folders.clearTarget.gameNameCn)
    : null

  return (
    <div className="max-h-[100cqh] w-full space-y-5 overflow-x-hidden overflow-y-auto p-4 pt-3 sm:p-5 sm:pt-4">
      <CgFoldersToolbar
        keywordInput={folders.keywordInput}
        sort={folders.sort}
        isEditMode={folders.isEditMode}
        isRefetching={folders.isRefetching}
        onKeywordChange={folders.setKeywordInput}
        onSortChange={folders.setSort}
        onEditModeChange={folders.setIsEditMode}
        onImport={() => folders.openImportDialog(null)}
        onRefresh={folders.refetch}
      />

      <SkeletonTransition loading={folders.isLoading} hasEntrance>
        <CgFoldersGrid
          items={folders.items}
          pageOffset={(folders.page - 1) * folders.pageSize}
          isEditMode={folders.isEditMode}
          isLoading={folders.isLoading}
          isRefetching={folders.isRefetching}
          isError={folders.isError}
          errorMessage={folders.errorMessage}
          hasActiveFilter={folders.hasActiveFilter}
          onRetry={folders.refetch}
          onImport={() => folders.openImportDialog(null)}
          onImportGame={(folder) => folders.openImportDialog(folder.gameId)}
          onClear={(folder) => folders.setClearTarget(folder)}
        />
      </SkeletonTransition>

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

      <CgImportDialog
        open={folders.importDialogOpen}
        initialGameId={folders.importTargetGameId}
        onClose={folders.closeImportDialog}
        onCompleted={(gameId) => folders.invalidateFolders(gameId)}
      />

      <CgDeleteDialog
        clearFolderTitle={clearFolderTitle}
        isSubmitting={folders.isClearing}
        onClose={() => folders.setClearTarget(null)}
        onConfirm={() => void folders.confirmClearFolder()}
      />
    </div>
  )
}
