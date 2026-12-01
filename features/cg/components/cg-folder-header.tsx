'use client'

import {
  ArrowLeftIcon,
  DownloadIcon,
  ExternalLinkIcon,
  ListChecksIcon,
  RefreshCwIcon,
  SearchIcon,
  Trash2Icon,
} from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'

import { EditModeToggle } from '@/components/edit-mode-toggle'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { CG_DETAIL_SORT_OPTIONS, CG_FILTER_CATEGORY_OPTIONS } from '@/features/cg/lib/cg-format'
import { cn } from '@/lib/utils'

import type { CgDetailSort } from '@/types/cg'

type CgFolderHeaderProps = {
  gameId: number
  gameTitle: string
  gameCover: string
  totalCount: number
  keywordInput: string
  categoryFilter: string
  sort: CgDetailSort
  isEditMode: boolean
  selectionMode: boolean
  isRefreshing: boolean
  onKeywordChange: (value: string) => void
  onCategoryFilterChange: (value: string) => void
  onSortChange: (value: CgDetailSort) => void
  onEditModeChange: (isEditMode: boolean) => void
  onImport: () => void
  onToggleSelection: () => void
  onRefresh: () => void
  onClearAll: () => void
}

export function CgFolderHeader(props: CgFolderHeaderProps) {
  const {
    gameId,
    gameTitle,
    gameCover,
    totalCount,
    keywordInput,
    categoryFilter,
    sort,
    isEditMode,
    selectionMode,
    isRefreshing,
    onKeywordChange,
    onCategoryFilterChange,
    onSortChange,
    onEditModeChange,
    onImport,
    onToggleSelection,
    onRefresh,
    onClearAll,
  } = props
  const [coverFailed, setCoverFailed] = useState(false)
  const trimmedCover = gameCover.trim()

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2.5">
        <Button asChild variant="outline" size="icon" aria-label="返回 CG 管理">
          <Link href="/cg">
            <ArrowLeftIcon />
          </Link>
        </Button>

        {trimmedCover && !coverFailed ? (
          <img
            src={trimmedCover}
            alt={gameTitle}
            referrerPolicy="no-referrer"
            className="size-9 shrink-0 rounded-md border object-cover"
            onError={() => setCoverFailed(true)}
          />
        ) : null}

        <h1 className="min-w-0 flex-1 truncate text-lg font-semibold" title={gameTitle}>
          {gameTitle}
        </h1>
        <Badge variant="outline" className="shrink-0 tabular-nums">
          {totalCount} 张 CG
        </Badge>

        <Button asChild variant="outline" size="sm" className="shrink-0">
          <Link href={`/game/info/${gameId}/cg`}>
            <ExternalLinkIcon />
            游戏详情
          </Link>
        </Button>
      </div>

      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative min-w-0 flex-1 sm:max-w-xs">
            <Input
              className="pr-4 pl-10"
              placeholder="搜索 CG 名称 / 来源 / 描述..."
              value={keywordInput}
              onChange={(e) => onKeywordChange(e.target.value)}
            />
            <SearchIcon className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2" />
          </div>

          <Select value={categoryFilter} onValueChange={onCategoryFilterChange}>
            <SelectTrigger className="w-32" aria-label="筛选 CG 分类">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CG_FILTER_CATEGORY_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={sort} onValueChange={(value) => onSortChange(value as CgDetailSort)}>
            <SelectTrigger className="w-32" aria-label="排序 CG 列表">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CG_DETAIL_SORT_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <EditModeToggle isEditMode={isEditMode} onChange={onEditModeChange} />
          <Button type="button" variant="outline" onClick={onImport}>
            <DownloadIcon />
            导入 CG
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={totalCount === 0 && !selectionMode}
            className={cn(selectionMode && 'border-primary bg-primary/10 text-primary')}
            onClick={onToggleSelection}
          >
            <ListChecksIcon />
            {selectionMode ? '退出多选' : '批量管理'}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="刷新并本地化 CG 图片"
            disabled={isRefreshing}
            onClick={onRefresh}
          >
            <RefreshCwIcon className={cn(isRefreshing && 'animate-spin')} />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="清空全部 CG"
            className="text-destructive hover:text-destructive"
            disabled={totalCount === 0}
            onClick={onClearAll}
          >
            <Trash2Icon />
          </Button>
        </div>
      </div>
    </div>
  )
}
