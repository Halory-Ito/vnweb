'use client'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { BusyLabel } from '@/components/ui/loading'
import { getCgDisplayName } from '@/features/cg/lib/cg-format'

import type { CgRecord } from '@/types/cg'

type CgDeleteDialogProps = {
  cg?: CgRecord | null
  batchCount?: number
  clearFolderTitle?: string | null
  isSubmitting: boolean
  onClose: () => void
  onConfirm: () => void
}

export function CgDeleteDialog({
  cg,
  batchCount = 0,
  clearFolderTitle,
  isSubmitting,
  onClose,
  onConfirm,
}: CgDeleteDialogProps) {
  const isOpen = Boolean(cg) || batchCount > 0 || Boolean(clearFolderTitle)

  let title = '确认删除 CG'
  let description = '此操作不可恢复。'
  let actionLabel = '确认删除'

  if (clearFolderTitle) {
    title = '确认清空 CG 文件夹'
    description = `将删除「${clearFolderTitle}」的全部 CG 记录及未被引用的本地 CG 文件，此操作不可恢复。`
    actionLabel = '确认清空'
  } else if (batchCount > 0) {
    title = '确认批量删除 CG'
    description = `将删除选中的 ${batchCount} 张 CG 及未被引用的本地 CG 文件，此操作不可恢复。`
  } else if (cg) {
    const name = getCgDisplayName(cg)
    description = `确定要删除「${name}」吗？未被引用的本地 CG 文件也会一并清理。`
  }

  return (
    <AlertDialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open && !isSubmitting) {
          onClose()
        }
      }}
    >
      <AlertDialogContent size="sm">
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isSubmitting}>取消</AlertDialogCancel>
          <AlertDialogAction variant="destructive" disabled={isSubmitting} onClick={onConfirm}>
            <BusyLabel busy={isSubmitting}>{actionLabel}</BusyLabel>
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
