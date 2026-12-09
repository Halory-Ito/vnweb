'use client'

import {
  ArrowDownWideNarrowIcon,
  ArrowUpAZIcon,
  CheckIcon,
  FolderOpenIcon,
  RefreshCwIcon,
  XIcon,
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { SCREENSHOT_MATCH_MODE_OPTIONS } from '@/lib/settings/screenshot-settings'

import type { ScreenshotSortMode } from '../../hooks/use-game-screenshots'
import type { ScreenshotMatchMode } from '@/types/game-screenshot'

type GameScreenshotsToolbarProps = {
  rootDirectory: string
  matchMode: ScreenshotMatchMode
  keywordDraft: string
  hasKeywordChanged: boolean
  sortMode: ScreenshotSortMode
  totalCount: number
  isBusy: boolean
  isFetching: boolean
  onPickRootDirectory: () => void
  onMatchModeChange: (mode: ScreenshotMatchMode) => void
  onKeywordDraftChange: (value: string) => void
  onApplyKeyword: () => void
  onClearKeyword: () => void
  onToggleSort: () => void
  onRefresh: () => void
}

export function GameScreenshotsToolbar({
  rootDirectory,
  matchMode,
  keywordDraft,
  hasKeywordChanged,
  sortMode,
  totalCount,
  isBusy,
  isFetching,
  onPickRootDirectory,
  onMatchModeChange,
  onKeywordDraftChange,
  onApplyKeyword,
  onClearKeyword,
  onToggleSort,
  onRefresh,
}: GameScreenshotsToolbarProps) {
  const placeholder = matchMode === 'prefix' ? '自定义图片名前缀' : '自定义子文件夹名'

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isBusy}
          title={rootDirectory || '选择截图根目录'}
          onClick={onPickRootDirectory}
          className="max-w-full min-w-0"
        >
          <FolderOpenIcon data-icon="inline-start" className="shrink-0" />
          <span className="max-w-52 truncate sm:max-w-72">{rootDirectory || '选择截图根目录'}</span>
        </Button>

        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          value={matchMode}
          disabled={isBusy}
          aria-label="截图匹配方式"
          onValueChange={(value) => {
            if (value === 'prefix' || value === 'subfolder') {
              onMatchModeChange(value)
            }
          }}
        >
          {SCREENSHOT_MATCH_MODE_OPTIONS.map((option) => (
            <ToggleGroupItem key={option.value} value={option.value}>
              {option.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <InputGroup className="h-8 w-full sm:w-52">
          <InputGroupInput
            value={keywordDraft}
            disabled={isBusy}
            placeholder={placeholder}
            aria-label={placeholder}
            onChange={(event) => onKeywordDraftChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                onApplyKeyword()
              }
            }}
          />
          {keywordDraft ? (
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                type="button"
                size="icon-xs"
                aria-label="清除自定义匹配词"
                disabled={isBusy}
                onClick={onClearKeyword}
              >
                <XIcon className="size-3.5" />
              </InputGroupButton>
            </InputGroupAddon>
          ) : null}
          {hasKeywordChanged ? (
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                type="button"
                size="icon-xs"
                aria-label="应用自定义匹配词"
                disabled={isBusy}
                onClick={onApplyKeyword}
              >
                <CheckIcon className="size-3.5" />
              </InputGroupButton>
            </InputGroupAddon>
          ) : null}
        </InputGroup>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onToggleSort}
          aria-label={
            sortMode === 'newest'
              ? '当前按时间排序，点击按名称排序'
              : '当前按名称排序，点击按时间排序'
          }
        >
          {sortMode === 'newest' ? (
            <>
              <ArrowDownWideNarrowIcon data-icon="inline-start" />
              最新
            </>
          ) : (
            <>
              <ArrowUpAZIcon data-icon="inline-start" />
              名称
            </>
          )}
        </Button>

        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          disabled={isFetching || isBusy}
          aria-label="刷新截图列表"
          onClick={onRefresh}
        >
          <RefreshCwIcon className={isFetching ? 'size-4 motion-safe:animate-spin' : 'size-4'} />
        </Button>

        <Badge variant="outline" className="h-8 px-2.5 tabular-nums">
          {totalCount} 张
        </Badge>
      </div>
    </div>
  )
}
