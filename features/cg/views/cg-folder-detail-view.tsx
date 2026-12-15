'use client'

import { AlertCircleIcon, ArrowLeftIcon } from 'lucide-react'
import Link from 'next/link'

import { Button } from '@/components/ui/button'
import { SkeletonTransition } from '@/components/ui/skeleton-transition'
import { CgDeleteDialog } from '@/features/cg/components/cg-delete-dialog'
import { CgEditDialog } from '@/features/cg/components/cg-edit-dialog'
import { CgFolderHeader } from '@/features/cg/components/cg-folder-header'
import { CgImportDialog } from '@/features/cg/components/cg-import-dialog'
import { CgManageGrid } from '@/features/cg/components/cg-manage-grid'
import { CgSelectionToolbar } from '@/features/cg/components/cg-selection-toolbar'
import { CgViewerDialog } from '@/features/cg/components/cg-viewer-dialog'
import { useCgBatchActions } from '@/features/cg/hooks/use-cg-batch-actions'
import { useCgFolderDetail } from '@/features/cg/hooks/use-cg-folder-detail'
import { useCgGameBackground } from '@/features/cg/hooks/use-cg-game-background'
import { getCgGameTitle } from '@/features/cg/lib/cg-format'
import { cn } from '@/lib/utils'

export function CgFolderDetailView({ gameId }: { gameId: number }) {
  const detail = useCgFolderDetail(gameId)
  const batch = useCgBatchActions({
    gameId,
    onDeleted: (deletedIds) => {
      if (detail.viewingCg && deletedIds.includes(detail.viewingCg.id)) {
        detail.setViewingCgId(null)
      }
    },
  })

  useCgGameBackground(detail.game?.bg, Boolean(detail.game))

  if (!detail.isLoading && detail.isError && !detail.game) {
    return (
      <div className="flex h-full min-h-[50vh] flex-col items-center justify-center gap-4 p-6 text-center">
        <div className="border-destructive/30 bg-destructive/10 text-destructive flex size-12 items-center justify-center rounded-full border">
          <AlertCircleIcon className="size-6" />
        </div>
        <p className="text-sm font-medium">{detail.errorMessage || '无法打开该游戏 CG 文件夹'}</p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button type="button" variant="outline" onClick={detail.refetch}>
            重新加载
          </Button>
          <Button asChild variant="outline">
            <Link href="/cg">
              <ArrowLeftIcon />
              返回 CG 管理
            </Link>
          </Button>
        </div>
      </div>
    )
  }

  const gameTitle = detail.game ? getCgGameTitle(detail.game.name, detail.game.nameCn) : 'CG 管理'

  const toggleSelectAll = () => {
    const visibleIds = detail.filteredCgs.map((item) => item.id)
    if (batch.selectedCount >= visibleIds.length) {
      batch.selectAll([])
      return
    }
    batch.selectAll(visibleIds)
  }

  const handleConfirmDelete = () => {
    if (detail.clearDialogOpen) {
      void detail.confirmClearAll()
      return
    }
    if (batch.confirmOpen) {
      void batch.confirmBatchDelete()
      return
    }
    if (detail.deleteTarget) {
      void detail.confirmDeleteSingle()
    }
  }

  const handleCloseDelete = () => {
    detail.setClearDialogOpen(false)
    batch.setConfirmOpen(false)
    detail.setDeleteTarget(null)
  }

  return (
    <div
      className={cn(
        'max-h-[100cqh] w-full space-y-5 overflow-x-hidden overflow-y-auto p-4 pt-3 sm:p-5 sm:pt-4',
        batch.selectedCount > 0 && 'pb-20',
      )}
    >
      <CgFolderHeader
        gameId={gameId}
        gameTitle={gameTitle}
        gameCover={detail.game?.cover ?? ''}
        totalCount={detail.cgs.length}
        keywordInput={detail.keywordInput}
        categoryFilter={detail.categoryFilter}
        sort={detail.sort}
        isEditMode={detail.isEditMode}
        selectionMode={batch.selectionMode}
        isRefreshing={detail.isRefetching || detail.isLocalizing}
        onKeywordChange={detail.setKeywordInput}
        onCategoryFilterChange={detail.setCategoryFilter}
        onSortChange={detail.setSort}
        onEditModeChange={detail.setIsEditMode}
        onImport={() => detail.setImportDialogOpen(true)}
        onToggleSelection={batch.toggleSelectionMode}
        onRefresh={() => void detail.handleRefreshAndLocalize()}
        onClearAll={() => detail.setClearDialogOpen(true)}
      />

      <SkeletonTransition loading={detail.isLoading} hasEntrance>
        <CgManageGrid
          cgs={detail.filteredCgs}
          isEditMode={detail.isEditMode}
          isLoading={detail.isLoading}
          isRefetching={detail.isRefetching}
          isError={detail.isError}
          errorMessage={detail.errorMessage}
          hasActiveFilter={detail.hasActiveFilter}
          selectionMode={batch.selectionMode}
          selectedIds={batch.selectedIds}
          onRetry={detail.refetch}
          onImport={() => detail.setImportDialogOpen(true)}
          onView={(cg) => detail.setViewingCgId(cg.id)}
          onEdit={(cg) => detail.setEditingCg(cg)}
          onDelete={(cg) => detail.setDeleteTarget(cg)}
          onToggleSelect={batch.toggleSelect}
        />
      </SkeletonTransition>

      <CgSelectionToolbar
        selectedCount={batch.selectedCount}
        totalCount={detail.filteredCgs.length}
        isBusy={batch.isBusy}
        onDelete={batch.requestDelete}
        onBatchCategory={(category) => void batch.applyBatchCategory(category)}
        onClear={batch.clearSelection}
        onToggleSelectAll={toggleSelectAll}
      />

      <CgViewerDialog
        cg={detail.viewingCg}
        currentIndex={detail.viewingIndex}
        totalCount={detail.filteredCgs.length}
        isApplyingMedia={detail.isApplyingMedia}
        onClose={() => detail.setViewingCgId(null)}
        onPrev={detail.goPrevCg}
        onNext={detail.goNextCg}
        onSetAsBackground={(cg) => void detail.handleApplyToGame(cg, 'bg')}
        onSetAsCover={(cg) => void detail.handleApplyToGame(cg, 'cover')}
        onEdit={(cg) => detail.setEditingCg(cg)}
        onDelete={(cg) => detail.setDeleteTarget(cg)}
      />

      <CgEditDialog
        cg={detail.editingCg}
        onClose={() => detail.setEditingCg(null)}
        onSuccess={() => detail.invalidateFolder()}
      />

      <CgImportDialog
        open={detail.importDialogOpen}
        fixedGameId={gameId}
        defaultKeyword={detail.game?.nameCn || detail.game?.name || ''}
        onClose={() => detail.setImportDialogOpen(false)}
        onCompleted={() => detail.invalidateFolder()}
      />

      <CgDeleteDialog
        cg={detail.deleteTarget}
        batchCount={batch.confirmOpen ? batch.selectedCount : 0}
        clearFolderTitle={detail.clearDialogOpen ? gameTitle : null}
        isSubmitting={detail.isDeleting || batch.isDeleting || detail.isClearing}
        onClose={handleCloseDelete}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}
