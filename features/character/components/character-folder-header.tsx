'use client'

import {
  ArrowLeftIcon,
  DownloadIcon,
  ExternalLinkIcon,
  ListChecksIcon,
  PlusIcon,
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
import { cn } from '@/lib/utils'

type CharacterFolderHeaderProps = {
  gameId: number
  gameTitle: string
  gameCover: string
  totalCount: number
  keywordInput: string
  isEditMode: boolean
  selectionMode: boolean
  isRefreshing: boolean
  onKeywordChange: (value: string) => void
  onEditModeChange: (isEditMode: boolean) => void
  onCreate: () => void
  onSync: () => void
  onToggleSelection: () => void
  onRefresh: () => void
  onClearAll: () => void
}

export function CharacterFolderHeader({
  gameId,
  gameTitle,
  gameCover,
  totalCount,
  keywordInput,
  isEditMode,
  selectionMode,
  isRefreshing,
  onKeywordChange,
  onEditModeChange,
  onCreate,
  onSync,
  onToggleSelection,
  onRefresh,
  onClearAll,
}: CharacterFolderHeaderProps) {
  const [coverFailed, setCoverFailed] = useState(false)
  const trimmedCover = gameCover.trim()

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2.5">
        <Button asChild variant="outline" size="icon" aria-label="返回角色管理">
          <Link href="/character">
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
          {totalCount} 名角色
        </Badge>

        <Button asChild variant="outline" size="sm" className="shrink-0">
          <Link href={`/game/info/${gameId}/characters`}>
            <ExternalLinkIcon />
            游戏详情
          </Link>
        </Button>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative min-w-0 flex-1 lg:max-w-md">
          <Input
            className="pr-4 pl-10"
            placeholder="搜索当前游戏角色..."
            value={keywordInput}
            onChange={(event) => onKeywordChange(event.target.value)}
          />
          <SearchIcon className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2" />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <EditModeToggle isEditMode={isEditMode} onChange={onEditModeChange} />

          <Button type="button" variant="outline" onClick={onCreate}>
            <PlusIcon />
            新增角色
          </Button>

          <Button type="button" variant="outline" onClick={onSync}>
            <DownloadIcon />
            同步角色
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
            aria-label="刷新并本地化角色图片"
            disabled={isRefreshing}
            onClick={onRefresh}
          >
            <RefreshCwIcon className={cn(isRefreshing && 'animate-spin')} />
          </Button>

          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="清空全部角色"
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
