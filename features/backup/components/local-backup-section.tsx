'use client'

import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { BusyLabel } from '@/components/ui/loading'
import { useBackupSettingsContext } from '@/features/backup/context/backup-settings-context'

export function LocalBackupSection() {
  const {
    isExporting,
    isImporting,
    importFileInputRef,
    handleExport,
    handleImportFileChange,
    restoreStatus,
    restartDesktop,
    isRestarting,
  } = useBackupSettingsContext()

  return (
    <section
      aria-labelledby="local-backup-settings"
      className="dark:border-input dark:bg-input/20 space-y-4 rounded-xl border p-4 sm:p-6"
    >
      <h2 id="local-backup-settings" className="text-base font-semibold">
        本地备份
      </h2>
      {restoreStatus ? (
        <div className="flex flex-wrap items-center justify-between gap-2" role="status">
          <span className={restoreStatus.status === 'error' ? 'text-destructive' : 'text-sm'}>
            {restoreStatus.message}
          </span>
          {restoreStatus.status === 'pending' && restartDesktop ? (
            <Button variant="outline" disabled={isRestarting} onClick={() => restartDesktop()}>
              重启服务
            </Button>
          ) : null}
        </div>
      ) : null}
      <div className="divide-border/60 divide-y">
        <div className="flex min-h-9 items-center justify-between gap-3 pb-3">
          <Label>导出备份</Label>
          <Button
            type="button"
            variant="outline"
            disabled={isExporting}
            onClick={() => void handleExport()}
          >
            <BusyLabel busy={isExporting}>导出为</BusyLabel>
          </Button>
        </div>
        <div className="flex min-h-9 items-center justify-between gap-3 pt-3">
          <Label>导入备份</Label>
          <div>
            <input
              ref={importFileInputRef}
              type="file"
              accept=".zip"
              className="hidden"
              onChange={(event) => void handleImportFileChange(event)}
            />
            <Button
              type="button"
              variant="outline"
              disabled={isImporting || restoreStatus?.status === 'pending'}
              onClick={() => importFileInputRef.current?.click()}
            >
              <BusyLabel busy={isImporting}>导入自</BusyLabel>
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}
