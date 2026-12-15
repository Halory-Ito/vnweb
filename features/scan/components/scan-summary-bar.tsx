'use client'

import { AlertCircleIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { BusyLabel } from '@/components/ui/loading'
import { cn } from '@/lib/utils'

type ScanSummaryBarProps = {
  batchPosition: string | null
  canScanAll: boolean
  failedCount?: number | null
  isAnyScanning: boolean
  isScanningAll: boolean
  onOpenFailed: () => void
  onScanAll: () => void
  onOpenGlobalSettings: () => void
}

export function ScanSummaryBar({
  batchPosition,
  canScanAll,
  failedCount,
  isAnyScanning,
  isScanningAll,
  onOpenFailed,
  onScanAll,
  onOpenGlobalSettings,
}: ScanSummaryBarProps) {
  return (
    <section aria-label="扫描操作" className="flex flex-wrap items-center justify-start gap-2">
      {failedCount !== undefined && failedCount !== 0 && (
        <Button
          type="button"
          variant="outline"
          onClick={onOpenFailed}
          className={cn(
            'gap-1.5 rounded-full px-3 text-sm font-medium tabular-nums',
            failedCount !== null &&
              failedCount > 0 &&
              'border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive/15 hover:text-destructive',
          )}
        >
          <AlertCircleIcon className="size-3.5" />
          <span>{failedCount === null ? '重试读取失败记录' : '失败：' + failedCount}</span>
        </Button>
      )}

      <Button
        type="button"
        variant="outline"
        disabled={!canScanAll || isAnyScanning || isScanningAll}
        onClick={onScanAll}
        className="flex-1 sm:flex-none"
      >
        {batchPosition ? (
          <span aria-live="polite" className="tabular-nums">
            扫描中 {batchPosition}
          </span>
        ) : (
          <BusyLabel busy={isScanningAll}>扫描全部</BusyLabel>
        )}
      </Button>
      <Button
        type="button"
        variant="outline"
        onClick={onOpenGlobalSettings}
        className="flex-1 sm:flex-none"
      >
        全局设置
      </Button>
    </section>
  )
}
