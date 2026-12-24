'use client'

import { Loader2Icon } from 'lucide-react'

import { OstBatchDeleteControls } from '../components/ost-batch-delete-controls'
import { OstDeleteDialog } from '../components/ost-delete-dialog'
import { OstFormDialog } from '../components/ost-form-dialog'
import { OstManageContent } from '../components/ost-manage-content'
import { OstSearchToolbar } from '../components/ost-search-toolbar'
import { useOstBatchDelete } from '../hooks/use-ost-batch-delete'
import { useOstManage } from '../hooks/use-ost-manage'
import { Button } from '@/components/ui/button'
import { SkeletonTransition } from '@/components/ui/skeleton-transition'

export function OstManageView() {
  const manage = useOstManage()
  const batch = useOstBatchDelete(manage.items)

  return (
    <div
      ref={manage.scrollRef}
      className="manage-content max-h-[100cqh] w-full space-y-5 overflow-x-hidden overflow-y-scroll p-4 pt-3 sm:p-5 sm:pt-4"
    >
      <OstSearchToolbar
        keywordInput={manage.keywordInput}
        onKeywordInputChange={manage.setKeywordInput}
        onSearch={() => {}}
        onCreate={manage.openCreateDialog}
        isSelecting={batch.active}
        batchControls={<OstBatchDeleteControls batch={batch} hasItems={manage.items.length > 0} />}
      />

      <SkeletonTransition loading={manage.isLoading}>
        <OstManageContent
          items={manage.items}
          recordsPerTier={manage.recordsPerTier}
          tierCount={manage.tierCount}
          selectedItem={manage.selectedItem}
          batchSelection={batch.active ? batch.selectedIds : undefined}
          isLoading={manage.isLoading}
          isRefetching={manage.isRefetching}
          onSelect={batch.active ? batch.toggle : manage.selectItem}
          onEdit={manage.openEditDialog}
          onDelete={manage.setPendingDelete}
        />
      </SkeletonTransition>

      {manage.isFetchingNextPage ? (
        <Loader2Icon
          aria-label="加载更多唱片"
          className="text-muted-foreground mx-auto size-5 animate-spin"
        />
      ) : manage.hasNextPage &&
        (manage.isFetchNextPageError || typeof IntersectionObserver === 'undefined') ? (
        <Button variant="outline" className="mx-auto flex" onClick={manage.loadMore}>
          {manage.isFetchNextPageError ? '重试加载' : '加载更多'}
        </Button>
      ) : manage.hasNextPage ? (
        <div ref={manage.bottomRef} className="h-px" aria-hidden="true" />
      ) : null}

      <OstFormDialog
        open={manage.dialogOpen}
        editingItem={manage.editingItem}
        isSubmitting={manage.isSubmitting}
        onOpenChange={manage.handleDialogOpenChange}
        onSubmit={manage.handleSubmit}
      />

      <OstDeleteDialog
        item={manage.pendingDelete}
        batchCount={batch.pendingCount}
        isSubmitting={manage.isSubmitting || batch.isDeleting}
        onOpenChange={(open) => {
          if (!open) {
            manage.setPendingDelete(null)
            batch.cancelDelete()
          }
        }}
        onConfirm={batch.pendingCount ? batch.confirmDelete : () => void manage.handleDelete()}
      />
    </div>
  )
}
