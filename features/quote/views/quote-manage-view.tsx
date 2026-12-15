'use client'

import { QuoteDeleteDialog } from '../components/quote-delete-dialog'
import { QuoteExportDialog } from '../components/quote-export-dialog'
import { QuoteFormDialog } from '../components/quote-form-dialog'
import { QuoteManageContent } from '../components/quote-manage-content'
import { QuoteToolArea } from '../components/quote-tool-area'
import { useQuoteManage } from '../hooks/use-quote-manage'
import { SkeletonTransition } from '@/components/ui/skeleton-transition'

export function QuoteManageView() {
  const manage = useQuoteManage()

  return (
    <div className="h-full w-full space-y-5 overflow-x-hidden overflow-y-auto p-4 pt-3 sm:p-5 sm:pt-4">
      <div className="enter-page">
        <QuoteToolArea
          keywordInput={manage.keywordInput}
          isEditMode={manage.isEditMode}
          isExporting={manage.exportDialog.isExporting}
          onKeywordInputChange={manage.setKeywordInput}
          onEditModeChange={manage.setIsEditMode}
          onSearch={() => {}}
          onCreate={manage.openCreateDialog}
          onExport={manage.exportDialog.openDialog}
        />
      </div>

      <div>
        <SkeletonTransition loading={manage.isLoading} hasEntrance>
          <QuoteManageContent
            key={manage.searchKeyword}
            items={manage.items}
            isEditMode={manage.isEditMode}
            isLoading={manage.isLoading}
            isRefetching={manage.isRefetching}
            isError={manage.isError}
            onRetry={manage.refetch}
            hasNextPage={manage.hasNextPage}
            onLoadMore={manage.fetchNextPage}
            isLoadingMore={manage.isFetchingNextPage}
            hasLoadMoreError={manage.isFetchNextPageError}
            onEdit={manage.openEditDialog}
            onDelete={manage.setPendingDelete}
          />
        </SkeletonTransition>
      </div>

      <QuoteFormDialog
        open={manage.dialogOpen}
        editingId={manage.editingItem?.id ?? null}
        form={manage.form}
        gameOptions={manage.gameOptions}
        isSubmitting={manage.isSubmitting}
        onOpenChange={manage.handleDialogOpenChange}
        onFormChange={manage.setForm}
        onSubmit={() => void manage.handleSubmit()}
      />

      <QuoteDeleteDialog
        item={manage.pendingDelete}
        isSubmitting={manage.isSubmitting}
        onOpenChange={(open) => {
          if (!open) {
            manage.setPendingDelete(null)
          }
        }}
        onConfirm={() => void manage.handleDelete()}
      />

      <QuoteExportDialog
        open={manage.exportDialog.open}
        gameOptions={manage.gameOptions}
        selectedGameIds={manage.exportDialog.selectedGameIds}
        method={manage.exportDialog.method}
        isExporting={manage.exportDialog.isExporting}
        allSelected={manage.exportDialog.allSelected}
        someSelected={manage.exportDialog.someSelected}
        onOpenChange={manage.exportDialog.setOpen}
        onToggleGame={manage.exportDialog.toggleGame}
        onToggleAll={manage.exportDialog.toggleAll}
        onMethodChange={manage.exportDialog.setMethod}
        onSubmit={() => void manage.exportDialog.submit()}
      />
    </div>
  )
}
