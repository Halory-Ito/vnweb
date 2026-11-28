'use client'

import { DownloadIcon, RefreshCwIcon, SearchIcon } from 'lucide-react'

import { EditModeToggle } from '@/components/edit-mode-toggle'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'

import type { CharacterFoldersSort } from '@/types/character'

type CharacterFoldersToolbarProps = {
  keywordInput: string
  sort: CharacterFoldersSort
  isEditMode: boolean
  isRefetching: boolean
  onKeywordChange: (value: string) => void
  onSortChange: (value: CharacterFoldersSort) => void
  onEditModeChange: (isEditMode: boolean) => void
  onImport: () => void
  onRefresh: () => void
}

export function CharacterFoldersToolbar({
  keywordInput,
  sort,
  isEditMode,
  isRefetching,
  onKeywordChange,
  onSortChange,
  onEditModeChange,
  onImport,
  onRefresh,
}: CharacterFoldersToolbarProps) {
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="relative min-w-0 flex-1 lg:max-w-md">
        <Input
          className="pr-4 pl-10"
          placeholder="搜索游戏名 / 角色名..."
          value={keywordInput}
          onChange={(event) => onKeywordChange(event.target.value)}
        />
        <SearchIcon className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2" />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Select value={sort} onValueChange={(value) => onSortChange(value as CharacterFoldersSort)}>
          <SelectTrigger className="w-32" aria-label="排序角色文件夹">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="count_desc">角色最多</SelectItem>
            <SelectItem value="recent">最近添加</SelectItem>
            <SelectItem value="name_asc">游戏名称</SelectItem>
          </SelectContent>
        </Select>

        <EditModeToggle isEditMode={isEditMode} onChange={onEditModeChange} />

        <Button type="button" variant="outline" onClick={onImport}>
          <DownloadIcon />
          导入角色
        </Button>

        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="刷新角色文件夹"
          disabled={isRefetching}
          onClick={onRefresh}
        >
          <RefreshCwIcon className={cn(isRefetching && 'animate-spin')} />
        </Button>
      </div>
    </div>
  )
}
