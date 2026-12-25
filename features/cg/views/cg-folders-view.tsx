'use client'

import { Loader2Icon } from 'lucide-react'

import { Button } from '@/components/ui/button'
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
    <div className="manage-content @container max-h-[100cqh] w-full space-y-5 overflow-x-hidden overflow-y-auto p-4 pt-3 sm:p-5 sm:pt-4">
      <CgFoldersToolbar
        keywordInput={folders.keywordInput}
        sort={folders.sort}
        isRefetching={folders.isRefetching}
        onKeywordChange={folders.setKeywordInput}
        onSortChange={folders.setSort}
        onImport={() => folders.openImportDialog(null)}
        onRefresh={folders.refetch}
      />

      <SkeletonTransition loading={folders.isLoading} hasEntrance>
        <CgFoldersGrid
          items={folders.items}
          pageOffset={0}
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

      {folders.hasNextPage ? <div ref={folders.observeBottom} className="h-8" /> : null}

      {folders.isFetchingNextPage ? (
        <div role="status" className="flex justify-center py-2">
          <Loader2Icon className="size-4 animate-spin" />
          <span className="sr-only">正在加载更多 CG 文件夹</span>
        </div>
      ) : null}

      {folders.hasNextPage &&
      (folders.isFetchNextPageError || typeof IntersectionObserver === 'undefined') ? (
        <Button variant="outline" className="mx-auto flex" onClick={folders.loadMore}>
          {folders.isFetchNextPageError ? '重试加载' : '加载更多'}
        </Button>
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
