'use client'

import { Loader2Icon, RefreshCcwIcon, Trash2Icon } from 'lucide-react'

import { ScanCorrectionDialog } from './scan-correction-dialog'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

import type { ScanErrorItem, ScannerItem, ScanCorrection } from '../types'

type ScanErrorsDialogProps = {
  open: boolean
  items: ScanErrorItem[]
  isLoading: boolean
  isRetrying: boolean
  isDeleting: boolean
  isAnyScanning: boolean
  onOpenChange: (open: boolean) => void
  onRetryAll: () => void
  scanners: ScannerItem[]
  onRetryItem: (item: ScanErrorItem, correction?: ScanCorrection) => void
  onDeleteItem: (id: number) => void
  onClearAll: () => void
}

export function ScanErrorsDialog({
  open,
  items,
  isLoading,
  isRetrying,
  isDeleting,
  isAnyScanning,
  onOpenChange,
  onRetryAll,
  scanners,
  onRetryItem,
  onDeleteItem,
  onClearAll,
}: ScanErrorsDialogProps) {
  const retryDisabled = items.length === 0 || isRetrying || isAnyScanning || isDeleting

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>失败列表</DialogTitle>
          <DialogDescription className="sr-only">
            查看失败原因、修改识别信息或重试扫描
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-72 overflow-y-auto">
          {isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, index) => (
                <Skeleton key={index} className="h-14 w-full rounded-md" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="text-muted-foreground py-8 text-center text-sm">暂无失败项</div>
          ) : (
            <div className="divide-border/60 divide-y">
              {items.map((item) => (
                <div key={item.id} className="flex items-start justify-between gap-3 py-2.5">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="text-sm font-medium break-words">{item.error}</div>
                    <div className="text-muted-foreground truncate text-xs" title={item.directory}>
                      目录：{item.directory}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <ScanCorrectionDialog
                      item={item}
                      provider={scanners.find((scanner) => scanner.id === item.scannerId)?.provider}
                      disabled={retryDisabled}
                      onRetry={onRetryItem}
                    />
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon-sm"
                          disabled={!item.scannerId || isRetrying || isAnyScanning || isDeleting}
                          onClick={() => onRetryItem(item)}
                          aria-label="重试该失败项"
                        >
                          <RefreshCcwIcon className="size-3.5" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        {item.scannerId ? '重试该项' : '所属扫描目录已删除'}
                      </TooltipContent>
                    </Tooltip>

                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon-sm"
                          disabled={isRetrying || isDeleting}
                          onClick={() => onDeleteItem(item.id)}
                          aria-label="移除该失败记录"
                          className="text-muted-foreground hover:text-destructive hover:border-destructive/40"
                        >
                          <Trash2Icon className="size-3.5" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>移除记录</TooltipContent>
                    </Tooltip>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <DialogFooter className="flex-col gap-2 sm:flex-row">
          <Button
            type="button"
            variant="outline"
            disabled={items.length === 0 || isRetrying || isDeleting}
            onClick={onClearAll}
            className="w-full sm:w-auto"
          >
            清空列表
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={retryDisabled}
            onClick={onRetryAll}
            className="w-full sm:w-auto"
          >
            {isRetrying ? (
              <Loader2Icon className="size-4 animate-spin" />
            ) : (
              <RefreshCcwIcon className="size-4" />
            )}
            重试全部
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="w-full sm:w-auto"
          >
            关闭
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
