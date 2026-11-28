'use client'

import { AlertCircleIcon } from 'lucide-react'

import { CharacterBatchImportFilters } from './character-batch-import-filters'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Skeleton } from '@/components/ui/skeleton'
import {
  getGameFolderTitle,
  type CharacterImportBindingFilter,
  type CharacterImportStatusFilter,
} from '@/features/character/lib/character-format'

import type { CharacterImportCandidate } from '@/types/character'

type CharacterBatchImportListProps = {
  candidates: CharacterImportCandidate[]
  filteredCandidates: CharacterImportCandidate[]
  activeSource: string
  keyword: string
  bindingFilter: CharacterImportBindingFilter
  statusFilter: CharacterImportStatusFilter
  selectedGameIds: number[]
  unimportedCount: number
  isLoading: boolean
  isError: boolean
  errorMessage: string
  disabled: boolean
  onKeywordChange: (value: string) => void
  onBindingFilterChange: (value: CharacterImportBindingFilter) => void
  onStatusFilterChange: (value: CharacterImportStatusFilter) => void
  onToggleGame: (gameId: number) => void
  onSelectUnimported: () => void
  onSelectAllFiltered: () => void
  onClearSelection: () => void
  onRetry: () => void
}

export function CharacterBatchImportList({
  candidates,
  filteredCandidates,
  activeSource,
  keyword,
  bindingFilter,
  statusFilter,
  selectedGameIds,
  unimportedCount,
  isLoading,
  isError,
  errorMessage,
  disabled,
  onKeywordChange,
  onBindingFilterChange,
  onStatusFilterChange,
  onToggleGame,
  onSelectUnimported,
  onSelectAllFiltered,
  onClearSelection,
  onRetry,
}: CharacterBatchImportListProps) {
  const selectedSet = new Set(selectedGameIds)

  return (
    <div className="space-y-2.5">
      <CharacterBatchImportFilters
        keyword={keyword}
        bindingFilter={bindingFilter}
        statusFilter={statusFilter}
        filteredCount={filteredCandidates.length}
        selectedCount={selectedGameIds.length}
        unimportedCount={unimportedCount}
        disabled={disabled}
        onKeywordChange={onKeywordChange}
        onBindingFilterChange={onBindingFilterChange}
        onStatusFilterChange={onStatusFilterChange}
        onSelectUnimported={onSelectUnimported}
        onSelectAllFiltered={onSelectAllFiltered}
        onClearSelection={onClearSelection}
      />

      {isLoading ? (
        <div className="bg-muted/20 space-y-2 rounded-xl p-3">
          {Array.from({ length: 5 }, (_, index) => (
            <Skeleton key={index} className="h-8 w-full rounded-md" />
          ))}
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed p-6 text-center">
          <AlertCircleIcon className="text-destructive size-5" />
          <p className="text-sm">{errorMessage || '加载游戏列表失败'}</p>
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>
            重新加载
          </Button>
        </div>
      ) : !filteredCandidates.length ? (
        <div className="text-muted-foreground rounded-xl border border-dashed p-6 text-center text-sm">
          {candidates.length ? '未找到匹配的游戏' : '当前游戏库暂无游戏'}
        </div>
      ) : (
        <div className="divide-border/50 bg-muted/20 max-h-56 divide-y overflow-y-auto rounded-xl">
          {filteredCandidates.map((item) => {
            const title = getGameFolderTitle(item.gameName, item.gameNameCn)
            const hasBinding = Boolean(activeSource && item.bindings[activeSource])
            return (
              <label
                key={item.gameId}
                className="hover:bg-accent/40 flex cursor-pointer items-center gap-2.5 px-3 py-2 text-sm transition-colors"
              >
                <Checkbox
                  checked={selectedSet.has(item.gameId)}
                  disabled={disabled}
                  onCheckedChange={() => onToggleGame(item.gameId)}
                />
                <span className="min-w-0 flex-1 truncate" title={title}>
                  {title}
                </span>
                <span className="flex shrink-0 items-center gap-1.5">
                  {hasBinding ? (
                    <Badge variant="outline" className="text-xs">
                      已关联
                    </Badge>
                  ) : null}
                  <Badge variant="outline" className="text-xs tabular-nums">
                    {item.characterCount > 0 ? `${item.characterCount} 角色` : '未导入'}
                  </Badge>
                </span>
              </label>
            )
          })}
        </div>
      )}
    </div>
  )
}
