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
    <div className="manage-content h-full w-full space-y-5 overflow-x-hidden overflow-y-auto p-4 pt-3 sm:p-5 sm:pt-4">
      <div className="enter-page">
        <QuoteToolArea
          keywordInput={manage.keywordInput}
          isExporting={manage.exportDialog.isExporting}
          isManaging={manage.isManaging}
          hasItems={manage.items.length > 0}
          onKeywordInputChange={manage.setKeywordInput}
          onSearch={() => {}}
          onCreate={manage.openCreateDialog}
          onExport={manage.exportDialog.openDialog}
          onToggleManage={manage.toggleManaging}
        />
      </div>

      <div>
        <SkeletonTransition loading={manage.isLoading} hasEntrance>
          <QuoteManageContent
            key={manage.searchKeyword}
            items={manage.items}
            isLoading={manage.isLoading}
            isRefetching={manage.isRefetching}
            isError={manage.isError}
            onRetry={manage.refetch}
            hasNextPage={manage.hasNextPage}
            onLoadMore={manage.fetchNextPage}
            isLoadingMore={manage.isFetchingNextPage}
            hasLoadMoreError={manage.isFetchNextPageError}
            isManaging={manage.isManaging}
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
        search={manage.exportDialog.search}
        onSearch={manage.exportDialog.setSearch}
        gameOptions={manage.exportDialog.filteredGames}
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
