'use client'

import { AlertCircleIcon, ArrowLeftIcon } from 'lucide-react'
import Link from 'next/link'

import { Button } from '@/components/ui/button'
import { SkeletonTransition } from '@/components/ui/skeleton-transition'
import { CharacterDeleteDialog } from '@/features/character/components/character-delete-dialog'
import { CharacterDetailDialog } from '@/features/character/components/character-detail-dialog'
import { CharacterFolderHeader } from '@/features/character/components/character-folder-header'
import { CharacterFormDialog } from '@/features/character/components/character-form-dialog'
import { CharacterManageGrid } from '@/features/character/components/character-manage-grid'
import { CharacterSelectionToolbar } from '@/features/character/components/character-selection-toolbar'
import { CharacterSyncDialog } from '@/features/character/components/character-sync-dialog'
import { useCharacterBatchDelete } from '@/features/character/hooks/use-character-batch-delete'
import { useCharacterFolderDetail } from '@/features/character/hooks/use-character-folder-detail'
import { useCharacterGameBackground } from '@/features/character/hooks/use-character-game-background'
import { getGameFolderTitle } from '@/features/character/lib/character-format'
import { cn } from '@/lib/utils'

export function CharacterFolderDetailView({ gameId }: { gameId: number }) {
  const detail = useCharacterFolderDetail(gameId)
  const batch = useCharacterBatchDelete({
    gameId,
    onDeleted: (deletedIds) => {
      if (detail.viewingCharacter && deletedIds.includes(detail.viewingCharacter.id)) {
        detail.setViewingCharacterId(null)
      }
    },
  })

  useCharacterGameBackground(detail.game?.bg, Boolean(detail.game))

  if (!detail.isLoading && detail.isError && !detail.game) {
    return (
      <div className="flex h-full min-h-[50vh] flex-col items-center justify-center gap-4 p-6 text-center">
        <div className="border-destructive/30 bg-destructive/10 text-destructive flex size-12 items-center justify-center rounded-full border">
          <AlertCircleIcon className="size-6" />
        </div>
        <p className="text-sm font-medium">{detail.errorMessage || '无法打开该游戏角色文件夹'}</p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button type="button" variant="outline" onClick={detail.refetch}>
            重新加载
          </Button>
          <Button asChild variant="outline">
            <Link href="/character">
              <ArrowLeftIcon />
              返回角色管理
            </Link>
          </Button>
        </div>
      </div>
    )
  }

  const gameTitle = detail.game
    ? getGameFolderTitle(detail.game.name, detail.game.nameCn)
    : '角色管理'

  const toggleSelectAll = () => {
    const visibleIds = detail.filteredCharacters.map((item) => item.id)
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
      <CharacterFolderHeader
        gameId={gameId}
        gameTitle={gameTitle}
        gameCover={detail.game?.cover ?? ''}
        totalCount={detail.characters.length}
        keywordInput={detail.keywordInput}
        isEditMode={detail.isEditMode}
        selectionMode={batch.selectionMode}
        isRefreshing={detail.isRefetching || detail.isLocalizing}
        onKeywordChange={detail.setKeywordInput}
        onEditModeChange={detail.setIsEditMode}
        onCreate={detail.openCreateDialog}
        onSync={() => detail.setSyncDialogOpen(true)}
        onToggleSelection={batch.toggleSelectionMode}
        onRefresh={() => void detail.handleRefreshAndLocalize()}
        onClearAll={() => detail.setClearDialogOpen(true)}
      />

      <SkeletonTransition loading={detail.isLoading} hasEntrance>
        <CharacterManageGrid
          characters={detail.filteredCharacters}
          isEditMode={detail.isEditMode}
          isLoading={detail.isLoading}
          isRefetching={detail.isRefetching}
          isError={detail.isError}
          errorMessage={detail.errorMessage}
          hasSearchKeyword={detail.hasSearchKeyword}
          selectionMode={batch.selectionMode}
          selectedIds={batch.selectedIds}
          onRetry={detail.refetch}
          onCreate={detail.openCreateDialog}
          onSync={() => detail.setSyncDialogOpen(true)}
          onView={(character) => detail.setViewingCharacterId(character.id)}
          onEdit={detail.openEditDialog}
          onDelete={(character) => detail.setDeleteTarget(character)}
          onToggleSelect={batch.toggleSelect}
        />
      </SkeletonTransition>

      <CharacterSelectionToolbar
        selectedCount={batch.selectedCount}
        totalCount={detail.filteredCharacters.length}
        isDeleting={batch.isDeleting}
        onDelete={batch.requestDelete}
        onClear={batch.clearSelection}
        onToggleSelectAll={toggleSelectAll}
      />

      <CharacterDetailDialog
        character={detail.viewingCharacter}
        currentIndex={detail.viewingIndex}
        totalCount={detail.filteredCharacters.length}
        onClose={() => detail.setViewingCharacterId(null)}
        onPrev={detail.goPrevCharacter}
        onNext={detail.goNextCharacter}
        onEdit={detail.openEditDialog}
        onDelete={(character) => detail.setDeleteTarget(character)}
      />

      <CharacterFormDialog
        open={detail.formDialog.open}
        defaultGameId={gameId}
        editingCharacter={detail.formDialog.editing}
        onClose={detail.closeFormDialog}
        onSuccess={() => detail.invalidateFolder()}
      />

      <CharacterSyncDialog
        open={detail.syncDialogOpen}
        gameId={gameId}
        gameTitle={gameTitle}
        initialBindings={detail.game?.bindings}
        onClose={() => detail.setSyncDialogOpen(false)}
        onSynced={() => detail.invalidateFolder()}
      />

      <CharacterDeleteDialog
        character={detail.deleteTarget}
        batchCount={batch.confirmOpen ? batch.selectedCount : 0}
        clearFolderTitle={detail.clearDialogOpen ? gameTitle : null}
        isSubmitting={detail.isDeleting || batch.isDeleting || detail.isClearing}
        onClose={handleCloseDelete}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}
