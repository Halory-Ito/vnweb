'use client'
import {
  DatabaseIcon,
  FileCode2Icon,
  FolderIcon,
  Gamepad2Icon,
  LayersIcon,
  ChevronRightIcon,
  PencilIcon,
  PlayIcon,
  SquareIcon,
  Trash2Icon,
  UsersIcon,
} from 'lucide-react'
import { memo } from 'react'

import {
  getProviderDisplayName,
  getScannerStatus,
  SCAN_PROGRESS_INDICATOR_CLASS,
} from '../lib/scan-helpers'
import { ScanStatusBadge } from './scan-status-badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

import type { ScannerItem } from '../types'

type ScanDirectoryRowProps = {
  canDownloadCharacters: boolean
  ready: boolean
  item: ScannerItem
  busy: boolean
  isScanning: boolean
  onStart: (id: number) => void
  onStop: (id: number) => void
  onSubdirs: (id: number) => void
  onEdit: (id: number) => void
  onDelete: (id: number) => void
}

function ScanDirectoryRowComponent({
  item,
  ready,
  canDownloadCharacters,
  busy,
  isScanning,
  onStart,
  onStop,
  onSubdirs,
  onEdit,
  onDelete,
}: ScanDirectoryRowProps) {
  const status = getScannerStatus(item, isScanning)
  const progressValue = item.progress ?? 0
  const ModeIcon = item.scanMode === 0 ? LayersIcon : FileCode2Icon

  return (
    <div
      onDoubleClick={(event) => {
        if (event.target instanceof Element && !event.target.closest('button')) onSubdirs(item.id)
      }}
      className="flex cursor-pointer flex-col gap-3 py-3.5 select-none first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <div className="bg-muted/60 text-muted-foreground border-border/60 mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg border">
          <FolderIcon className="size-4.5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium" title={item.directory}>
            {item.directory}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs font-normal tabular-nums">
            <span className="bg-muted/65 dark:bg-muted/45 text-foreground/90 inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-medium">
              <DatabaseIcon className="text-muted-foreground size-3 shrink-0" />
              <span>{getProviderDisplayName(item.provider)}</span>
            </span>
            <span className="bg-muted/50 dark:bg-muted/35 text-muted-foreground inline-flex items-center gap-1 rounded-md px-2 py-0.5">
              <ModeIcon className="size-3 shrink-0" />
              <span>{item.scanMode === 0 ? '层级扫描' : '可执行文件扫描'}</span>
            </span>
            <span className="bg-muted/50 dark:bg-muted/35 text-muted-foreground inline-flex items-center gap-1 rounded-md px-2 py-0.5">
              <Gamepad2Icon className="size-3 shrink-0" />
              <span>{item.gameCount ?? 0} 款游戏</span>
            </span>
            {item.downloadCharacters && canDownloadCharacters ? (
              <span className="bg-muted/50 dark:bg-muted/35 text-muted-foreground inline-flex items-center gap-1 rounded-md px-2 py-0.5">
                <UsersIcon className="size-3 shrink-0" />
                <span>含角色</span>
              </span>
            ) : null}
            {status.tone !== 'done' && (
              <span className="bg-muted/50 dark:bg-muted/35 text-muted-foreground inline-flex items-center gap-2 rounded-md px-2 py-0.5">
                <Progress
                  value={progressValue}
                  className={cn('h-1.5 w-14 sm:w-16', SCAN_PROGRESS_INDICATOR_CLASS[status.tone])}
                />
                <span>{progressValue}%</span>
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 sm:shrink-0 sm:justify-end">
        <ScanStatusBadge tone={status.tone} label={status.label} size="sm" />

        <div className="flex items-center gap-1">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                disabled={(busy || !ready) && !isScanning}
                onClick={() => (isScanning ? onStop(item.id) : onStart(item.id))}
                aria-label={isScanning ? '停止扫描' : '开始扫描'}
              >
                {isScanning ? (
                  <SquareIcon className="text-destructive size-3.5" />
                ) : (
                  <PlayIcon className="size-4" />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent>{isScanning ? '停止扫描' : '开始扫描'}</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                onClick={() => onSubdirs(item.id)}
                aria-label={`进入目录 ${item.directory}`}
              >
                <ChevronRightIcon className="size-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>进入目录</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                disabled={busy}
                onClick={() => onEdit(item.id)}
                aria-label="修改目录"
              >
                <PencilIcon className="size-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>修改目录</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                disabled={busy}
                onClick={() => onDelete(item.id)}
                aria-label="删除目录"
                className="text-muted-foreground hover:text-destructive hover:border-destructive/40"
              >
                <Trash2Icon className="size-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>删除目录</TooltipContent>
          </Tooltip>
        </div>
      </div>
    </div>
  )
}

export const ScanDirectoryRow = memo(ScanDirectoryRowComponent)
