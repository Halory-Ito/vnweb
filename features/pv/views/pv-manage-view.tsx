'use client'

import { PvCoverPicker } from '../components/pv-cover-picker'
import { PvDeleteDialog } from '../components/pv-delete-dialog'
import { PvFormDialog } from '../components/pv-form-dialog'
import { PvManageContent } from '../components/pv-manage-content'
import { PvPlayerDialog } from '../components/pv-player-dialog'
import { PvSearchToolbar } from '../components/pv-search-toolbar'
import { usePvManage } from '../hooks/use-pv-manage'
import { Button } from '@/components/ui/button'
import { SkeletonTransition } from '@/components/ui/skeleton-transition'
import { Spinner } from '@/components/ui/spinner'

import type { PvMetadata } from '@/types/pv'

export function PvManageView() {
  const pv = usePvManage()
  const formProps = {
    coverPicker: (
      <PvCoverPicker
        form={pv.form}
        onChange={(cover, coverFile) =>
          pv.setForm((current) => ({
            ...current,
            coverFile,
            metadata: { ...current.metadata, cover },
          }))
        }
      />
    ),
    form: pv.form,
    gameOptions: pv.gameOptions,
    categories: pv.categories,
    isSubmitting: pv.isSubmitting,
    onGameIdChange: (gameId: string) =>
      pv.setForm((current) =>
        current.gameId === gameId
          ? current
          : {
              ...current,
              gameId,
              metadata: { ...current.metadata, characters: [], character: '' },
            },
      ),
    onNameChange: (name: string) => pv.setForm((current) => ({ ...current, name })),
    onUrlChange: pv.updateUrl,
    onMetadataChange: (metadata: PvMetadata) => pv.setForm((current) => ({ ...current, metadata })),
  }

  return (
    <div className="flex h-full max-h-[100cqh] w-full flex-col gap-5 overflow-hidden p-4 pt-3 sm:p-5 sm:pt-4">
      <PvSearchToolbar
        keyword={pv.keyword}
        categories={pv.categories}
        category={pv.category}
        filters={pv.filters}
        activeFilterCount={pv.activeFilterCount}
        options={pv.filterOptions}
        total={pv.query.isPending ? undefined : pv.query.isLoadingError ? null : pv.total}
        onSearch={pv.updateKeyword}
        onCategoryChange={pv.updateCategory}
        onFilter={pv.updateFilter}
        onResetFilters={pv.resetFilters}
        onCreate={pv.openCreate}
      />
      <div
        role="region"
        aria-label="PV 展示区"
        className="manage-content min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-1 pt-1.5 pb-4"
      >
        <SkeletonTransition loading={pv.query.isLoading} hasEntrance>
          <PvManageContent
            items={pv.items}
            activeCategory={pv.category}
            hasMore={pv.hasMore}
            isLoading={pv.query.isLoading}
            isError={pv.query.isError}
            onRetry={() => void pv.query.refetch()}
            onSelect={(item) => pv.openPreview(item, false)}
            bottomRef={pv.observeBottom}
          />
        </SkeletonTransition>
        {pv.query.isFetchingNextPage && (
          <Spinner className="mx-auto my-3 size-5" aria-label="正在加载" />
        )}
        {pv.hasMore &&
          !pv.query.isFetching &&
          (pv.query.isFetchNextPageError || typeof IntersectionObserver === 'undefined') && (
            <Button variant="outline" className="mx-auto mt-3 flex" onClick={pv.loadMore}>
              {pv.query.isFetchNextPageError ? '重试加载' : '加载更多 PV'}
            </Button>
          )}
        {pv.options.isLoadingError && (
          <Button variant="outline" onClick={() => void pv.options.refetch()}>
            重试加载筛选项
          </Button>
        )}
      </div>
      {pv.creating && (
        <PvFormDialog
          {...formProps}
          open
          onOpenChange={(open) => {
            if (!pv.isSubmitting) pv.setCreating(open)
          }}
          onSubmit={(uploadedUrl) => void pv.save(uploadedUrl)}
        />
      )}
      {pv.activeItem && (
        <PvPlayerDialog
          {...formProps}
          item={pv.activeItem}
          editing={pv.editingPreview}
          onEditingChange={pv.setEditingPreview}
          onClose={pv.closePreview}
          onSave={() => void pv.save()}
          onDelete={() => pv.setPendingDelete(pv.activeItem)}
          onDuration={pv.fillDuration}
        />
      )}
      <PvDeleteDialog
        item={pv.pendingDelete}
        isSubmitting={pv.isSubmitting}
        onOpenChange={(open) => {
          if (!open && !pv.isSubmitting) pv.setPendingDelete(null)
        }}
        onConfirm={() => void pv.remove()}
      />
    </div>
  )
}
