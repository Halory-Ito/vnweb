'use client'

import { Button } from '@/components/ui/button'

type CharacterSelectionToolbarProps = {
  selectedCount: number
  totalCount: number
  isDeleting: boolean
  onDelete: () => void
  onClear: () => void
  onToggleSelectAll: () => void
}

export function CharacterSelectionToolbar({
  selectedCount,
  totalCount,
  isDeleting,
  onDelete,
  onClear,
  onToggleSelectAll,
}: CharacterSelectionToolbarProps) {
  if (selectedCount <= 0) {
    return null
  }

  const allSelected = totalCount > 0 && selectedCount >= totalCount

  return (
    <div className="bg-background/95 fixed bottom-4 left-1/2 z-50 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 flex-wrap items-center gap-2 rounded-lg border p-2 shadow-lg backdrop-blur">
      <Button
        type="button"
        variant="destructive"
        size="sm"
        disabled={isDeleting}
        onClick={onDelete}
      >
        删除
      </Button>
      <Button type="button" variant="outline" size="sm" disabled={isDeleting} onClick={onClear}>
        取消
      </Button>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={isDeleting || totalCount === 0}
        onClick={onToggleSelectAll}
      >
        {allSelected ? '取消全选' : '全选'}
      </Button>
      <span className="px-1 text-sm font-medium tabular-nums">已选择 {selectedCount} 项</span>
    </div>
  )
}
