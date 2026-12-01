'use client'

import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { useBackupSettingsContext } from '@/features/backup/context/backup-settings-context'

export function LocalBackupSection() {
  const { isExporting, isImporting, importFileInputRef, handleExport, handleImportFileChange } =
    useBackupSettingsContext()

  return (
    <section
      aria-labelledby="local-backup-settings"
      className="dark:border-input dark:bg-input/20 space-y-4 rounded-xl border p-4 sm:p-6"
    >
      <h2 id="local-backup-settings" className="text-base font-semibold">
        本地备份
      </h2>
      <div className="divide-border/60 divide-y">
        <div className="flex min-h-9 items-center justify-between gap-3 pb-3">
          <Label>导出备份</Label>
          <Button
            type="button"
            variant="outline"
            disabled={isExporting}
            onClick={() => void handleExport()}
          >
            {isExporting ? '导出中...' : '导出为'}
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
              disabled={isImporting}
              onClick={() => importFileInputRef.current?.click()}
            >
              {isImporting ? '导入中...' : '导入自'}
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}
