'use client'

import { DeleteScannerDialog } from '../components/delete-scanner-dialog'
import { ScanDirectoryList } from '../components/scan-directory-list'
import { ScanErrorsDialog } from '../components/scan-errors-dialog'
import { ScanGlobalSettingsDialog } from '../components/scan-global-settings-dialog'
import { ScanPreviewDialog } from '../components/scan-preview-dialog'
import { ScanSummaryBar } from '../components/scan-summary-bar'
import { ScannerFormDialog } from '../components/scanner-form-dialog'
import SubdirSelectDialog from '../components/subdir-select-dialog'
import { useScanManage } from '../hooks/use-scan-manage'

export function ScanView() {
  const manage = useScanManage()

  return (
    <div className="max-h-[100cqh] w-full space-y-4 overflow-x-hidden overflow-y-auto p-4 sm:p-5">
      <ScanSummaryBar
        summary={
          manage.isLoadingScanners ? undefined : manage.isScannersError ? null : manage.summary
        }
        scannerCount={manage.scanners.length}
        canScanAll={manage.readyIds.size > 0}
        totalGameCount={manage.totalGameCount}
        failedCount={
          manage.isLoadingErrors
            ? undefined
            : manage.isErrorsError
              ? null
              : manage.failedItems.length
        }
        isAnyScanning={manage.activeScanningIds.size > 0}
        isScanningAll={manage.isScanningAll}
        onOpenFailed={() => {
          if (!manage.isErrorsError) manage.setFailedDialogOpen(true)
          manage.refetchErrors()
        }}
        onScanAll={() => void manage.handleScanAll()}
        onOpenGlobalSettings={() => manage.setGlobalSettingOpen(true)}
      />

      <ScanDirectoryList
        scanners={manage.scanners}
        readyIds={manage.readyIds}
        activeScanningIds={manage.activeScanningIds}
        isLoading={manage.isLoadingScanners}
        isError={manage.isScannersError}
        errorMessage={manage.scannersErrorMessage}
        onRetry={manage.refetchScanners}
        onAdd={manage.openCreateDialog}
        onStart={(id) => void manage.handleStartScan(id)}
        onStop={(id) => void manage.handleStopScan(id)}
        onSubdirs={manage.openSubdirDialog}
        onEdit={manage.openEditDialog}
        onDelete={manage.openDeleteDialog}
      />

      {manage.preview.length > 0 && (
        <ScanPreviewDialog
          items={manage.preview}
          onCancel={manage.cancelPreview}
          onConfirm={manage.confirmPreview}
          pending={manage.isImporting}
        />
      )}
      <ScannerFormDialog
        open={manage.formDialog.open}
        mode={manage.formDialog.mode}
        initialScanner={manage.formDialog.scanner}
        enabledProviders={manage.enabledProviders}
        isSaving={manage.isSavingScanner}
        onOpenChange={(open) => {
          if (!open) {
            manage.setFormDialog({ open: false, mode: 'create', scanner: null })
          }
        }}
        onSubmit={manage.saveScanner}
      />

      <DeleteScannerDialog
        target={manage.deleteTarget}
        isDeleting={manage.isDeletingScanner}
        onOpenChange={(open) => {
          if (!open) {
            manage.setDeleteTarget(null)
          }
        }}
        onConfirm={manage.confirmDeleteScanner}
      />

      <ScanErrorsDialog
        open={manage.failedDialogOpen}
        items={manage.failedItems}
        isLoading={manage.isLoadingErrors}
        isRetrying={manage.isRetryingErrors}
        isDeleting={manage.isDeletingError}
        isAnyScanning={manage.activeScanningIds.size > 0}
        onOpenChange={manage.setFailedDialogOpen}
        onRetryAll={() => void manage.handleRetryFailed()}
        onRetryItem={(item) => void manage.handleRetryFailed(item)}
        onDeleteItem={(id) => manage.deleteScanError(id)}
        onClearAll={() => manage.deleteScanError(undefined)}
      />

      <ScanGlobalSettingsDialog
        loading={manage.isLoadingSettings}
        failed={manage.isSettingsError}
        onRetry={manage.refetchSettings}
        open={manage.globalSettingOpen}
        excludePaths={manage.excludePaths}
        isSaving={manage.isSavingSettings}
        onOpenChange={manage.setGlobalSettingOpen}
        onSave={manage.saveGlobalSettings}
      />

      <SubdirSelectDialog
        open={manage.subdirScannerId !== null}
        onOpenChange={(open) => {
          if (!open) {
            manage.setSubdirScannerId(null)
          }
        }}
        scannerId={manage.subdirScannerId ?? 0}
        onConfirm={(paths) => {
          if (manage.subdirScannerId) {
            void manage.handleStartScan(manage.subdirScannerId, paths)
          }
        }}
      />
    </div>
  )
}
