'use client'

import { ChevronDownIcon, TagIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { CG_CATEGORY_OPTIONS } from '@/features/cg/lib/cg-format'

type CgSelectionToolbarProps = {
  selectedCount: number
  totalCount: number
  isBusy: boolean
  onDelete: () => void
  onBatchCategory: (category: string) => void
  onClear: () => void
  onToggleSelectAll: () => void
}

export function CgSelectionToolbar({
  selectedCount,
  totalCount,
  isBusy,
  onDelete,
  onBatchCategory,
  onClear,
  onToggleSelectAll,
}: CgSelectionToolbarProps) {
  if (selectedCount <= 0) {
    return null
  }

  const allSelected = totalCount > 0 && selectedCount >= totalCount

  return (
    <div className="bg-background/95 fixed bottom-4 left-1/2 z-50 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 flex-wrap items-center gap-2 rounded-lg border p-2 shadow-lg backdrop-blur">
      <Button type="button" variant="destructive" size="sm" disabled={isBusy} onClick={onDelete}>
        删除
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="outline" size="sm" disabled={isBusy}>
            <TagIcon />
            批量分类
            <ChevronDownIcon />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="center">
          {CG_CATEGORY_OPTIONS.map((option) => (
            <DropdownMenuItem key={option.value} onSelect={() => onBatchCategory(option.value)}>
              {option.label}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => onBatchCategory('')}>设为未分类</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Button type="button" variant="outline" size="sm" disabled={isBusy} onClick={onClear}>
        取消
      </Button>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={isBusy || totalCount === 0}
        onClick={onToggleSelectAll}
      >
        {allSelected ? '取消全选' : '全选'}
      </Button>
      <span className="px-1 text-sm font-medium tabular-nums">已选择 {selectedCount} 项</span>
    </div>
  )
}
