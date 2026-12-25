'use client'

import dynamic from 'next/dynamic'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { BusyLabel } from '@/components/ui/loading'

import type { GameCardsData } from '../views/game-home'

const GameBulkUpdateMetadataDialog = dynamic(() =>
  import('@/features/game').then((mod) => mod.GameBulkUpdateMetadataDialog),
)
const GameMergeDialog = dynamic(() => import('@/features/game').then((mod) => mod.GameMergeDialog))

type HomeActionDialogsProps = {
  selectedGameIds: string[]
  selectedCount: number
  selectedCollectionCount: number
  gameCards: GameCardsData
  deleteConfirmOpen: boolean
  isDeletingGames: boolean
  onDeleteConfirmOpenChange: (open: boolean) => void
  onDeleteGames: () => void
  deleteCollectionsConfirmOpen: boolean
  isDeletingCollections: boolean
  onDeleteCollectionsConfirmOpenChange: (open: boolean) => void
  onDeleteCollections: () => void
  createCollectionOpen: boolean
  newCollectionName: string
  isAddingToCollection: boolean
  onCreateCollectionOpenChange: (open: boolean) => void
  onNewCollectionNameChange: (value: string) => void
  onCreateCollectionAndAdd: () => void
  metadataDialogOpen: boolean
  onMetadataDialogOpenChange: (open: boolean) => void
  mergeDialogOpen: boolean
  onMergeDialogOpenChange: (open: boolean) => void
  onClearSelection: () => void
}

export function HomeActionDialogs({
  selectedGameIds,
  selectedCount,
  selectedCollectionCount,
  gameCards,
  deleteConfirmOpen,
  isDeletingGames,
  onDeleteConfirmOpenChange,
  onDeleteGames,
  deleteCollectionsConfirmOpen,
  isDeletingCollections,
  onDeleteCollectionsConfirmOpenChange,
  onDeleteCollections,
  createCollectionOpen,
  newCollectionName,
  isAddingToCollection,
  onCreateCollectionOpenChange,
  onNewCollectionNameChange,
  onCreateCollectionAndAdd,
  metadataDialogOpen,
  onMetadataDialogOpenChange,
  mergeDialogOpen,
  onMergeDialogOpenChange,
  onClearSelection,
}: HomeActionDialogsProps) {
  return (
    <>
      <AlertDialog open={deleteConfirmOpen} onOpenChange={onDeleteConfirmOpenChange}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除游戏</AlertDialogTitle>
            <AlertDialogDescription>
              此操作将永久删除选中的 {selectedCount} 个游戏记录，无法撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeletingGames}>取消</AlertDialogCancel>
            <AlertDialogAction
              disabled={isDeletingGames}
              onClick={(e) => {
                e.preventDefault()
                onDeleteGames()
              }}
            >
              <BusyLabel busy={isDeletingGames}>确认删除</BusyLabel>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={deleteCollectionsConfirmOpen}
        onOpenChange={onDeleteCollectionsConfirmOpenChange}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除收藏夹</AlertDialogTitle>
            <AlertDialogDescription>
              此操作将删除选中的 {selectedCollectionCount} 个收藏夹，收藏夹内的游戏不会被删除。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeletingCollections}>取消</AlertDialogCancel>
            <AlertDialogAction
              disabled={isDeletingCollections}
              onClick={(e) => {
                e.preventDefault()
                onDeleteCollections()
              }}
            >
              <BusyLabel busy={isDeletingCollections}>确认删除</BusyLabel>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={createCollectionOpen} onOpenChange={onCreateCollectionOpenChange}>
        <DialogContent {...(selectedCount === 0 ? { 'aria-describedby': undefined } : {})}>
          <DialogHeader>
            <DialogTitle>{selectedCount > 0 ? '新建收藏夹并添加' : '新建收藏夹'}</DialogTitle>
            {selectedCount > 0 ? (
              <DialogDescription>
                将当前选中的 {selectedCount} 个游戏添加到新收藏夹。
              </DialogDescription>
            ) : null}
          </DialogHeader>
          <Input
            aria-label="收藏夹名称"
            placeholder="收藏夹名称"
            value={newCollectionName}
            onChange={(e) => onNewCollectionNameChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing && !isAddingToCollection) {
                onCreateCollectionAndAdd()
              }
            }}
          />
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onCreateCollectionOpenChange(false)}
            >
              取消
            </Button>
            <Button
              type="button"
              disabled={isAddingToCollection}
              onClick={onCreateCollectionAndAdd}
            >
              <BusyLabel busy={isAddingToCollection}>
                {selectedCount > 0 ? '创建并添加' : '创建'}
              </BusyLabel>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {metadataDialogOpen ? (
        <GameBulkUpdateMetadataDialog
          open={metadataDialogOpen}
          onOpenChange={onMetadataDialogOpenChange}
          gameIds={selectedGameIds}
        />
      ) : null}

      {mergeDialogOpen ? (
        <GameMergeDialog
          open={mergeDialogOpen}
          onOpenChange={onMergeDialogOpenChange}
          gameIds={selectedGameIds}
          gameNames={Object.fromEntries(
            selectedGameIds.map((id) => [id, gameCards.find((g) => g.id === id)?.title || id]),
          )}
          onMergeComplete={onClearSelection}
        />
      ) : null}
    </>
  )
}
