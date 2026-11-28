'use client'

import { AlertCircleIcon, FolderIcon, Gamepad2Icon, Loader2Icon } from 'lucide-react'

import { SCAN_PROGRESS_INDICATOR_CLASS, type ScanStatusTone } from '../lib/scan-helpers'
import { ScanStatusBadge } from './scan-status-badge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'

type ScanSummaryBarProps = {
  summary: {
    progress: number
    label: string
    tone: ScanStatusTone
  }
  scannerCount: number
  totalGameCount: number
  failedCount: number
  isAnyScanning: boolean
  isScanningAll: boolean
  onOpenFailed: () => void
  onScanAll: () => void
  onOpenGlobalSettings: () => void
}

export function ScanSummaryBar({
  summary,
  scannerCount,
  totalGameCount,
  failedCount,
  isAnyScanning,
  isScanningAll,
  onOpenFailed,
  onScanAll,
  onOpenGlobalSettings,
}: ScanSummaryBarProps) {
  return (
    <section
      aria-label="扫描概览"
      className="dark:border-input dark:bg-input/20 rounded-xl border p-4 sm:p-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <ScanStatusBadge tone={summary.tone} label={summary.label} size="md" />

          <div className="flex w-full items-center gap-2 sm:w-48">
            <Progress
              value={summary.progress}
              className={cn('h-2 flex-1', SCAN_PROGRESS_INDICATOR_CLASS[summary.tone])}
            />
            <span className="text-sm font-medium tabular-nums">{summary.progress}%</span>
          </div>

          <Badge
            variant="outline"
            className="bg-muted/55 dark:bg-muted/35 gap-1.5 px-3 py-1 text-sm tabular-nums"
          >
            <FolderIcon className="text-muted-foreground size-3.5" />
            <span>扫描器：{scannerCount}</span>
          </Badge>

          <Badge
            variant="outline"
            className="bg-muted/55 dark:bg-muted/35 gap-1.5 px-3 py-1 text-sm tabular-nums"
          >
            <Gamepad2Icon className="text-muted-foreground size-3.5" />
            <span>游戏：{totalGameCount}</span>
          </Badge>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onOpenFailed}
            className={cn(
              'gap-1.5 rounded-full px-3 text-sm font-medium tabular-nums',
              failedCount > 0 &&
                'border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive/15 hover:text-destructive',
            )}
          >
            <AlertCircleIcon className="size-3.5" />
            <span>失败：{failedCount}</span>
          </Button>
        </div>

        <div className="flex items-center gap-2 sm:shrink-0">
          <Button
            type="button"
            variant="outline"
            disabled={scannerCount === 0 || isAnyScanning}
            onClick={onScanAll}
            className="flex-1 sm:flex-none"
          >
            {isScanningAll ? (
              <>
                <Loader2Icon className="size-4 animate-spin" />
                扫描中...
              </>
            ) : (
              '扫描全部'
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
        </div>
      </div>
    </section>
  )
}
