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
import { getCharacterDisplayName } from '@/features/character/lib/character-format'

import type { CharacterRecord } from '@/types/character'

type CharacterDeleteDialogProps = {
  character?: CharacterRecord | null
  batchCount?: number
  clearFolderTitle?: string | null
  isSubmitting: boolean
  onClose: () => void
  onConfirm: () => void
}

export function CharacterDeleteDialog({
  character,
  batchCount = 0,
  clearFolderTitle,
  isSubmitting,
  onClose,
  onConfirm,
}: CharacterDeleteDialogProps) {
  const isOpen = Boolean(character) || batchCount > 0 || Boolean(clearFolderTitle)

  let title = '确认删除角色'
  let description = '此操作不可恢复。'
  let actionLabel = '确认删除'

  if (clearFolderTitle) {
    title = '确认清空角色信息'
    description = `将删除「${clearFolderTitle}」的全部角色数据及本地角色图片，此操作不可恢复。`
    actionLabel = '确认清空'
  } else if (batchCount > 0) {
    title = '确认批量删除角色'
    description = `将删除选中的 ${batchCount} 名角色及其未被引用的本地图片，此操作不可恢复。`
  } else if (character) {
    const name = getCharacterDisplayName(character)
    description = `确定要删除角色「${name}」吗？未被引用的本地图片也会一并清理。`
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
