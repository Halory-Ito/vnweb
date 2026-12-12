'use client'

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { BusyLabel } from '@/components/ui/loading'

import type { ScannerItem } from '../types'

type DeleteScannerDialogProps = {
  target: ScannerItem | null
  isDeleting: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
}

export function DeleteScannerDialog({
  target,
  isDeleting,
  onOpenChange,
  onConfirm,
}: DeleteScannerDialogProps) {
  return (
    <AlertDialog
      open={target !== null}
      onOpenChange={(open) => {
        if (!isDeleting && !open) {
          onOpenChange(false)
        }
      }}
    >
      <AlertDialogContent size="sm">
        <AlertDialogHeader>
          <AlertDialogTitle>删除扫描目录</AlertDialogTitle>
          <AlertDialogDescription className="break-all">
            确定要移除扫描目录「{target?.directory}」吗？已入库的游戏不会被删除。
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>取消</AlertDialogCancel>
          <Button type="button" variant="destructive" disabled={isDeleting} onClick={onConfirm}>
            <BusyLabel busy={isDeleting}>删除</BusyLabel>
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
