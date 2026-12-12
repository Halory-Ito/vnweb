'use client'

import { SearchIcon } from 'lucide-react'
import { useMemo } from 'react'

import { type ExternalSourceRow } from '../../hooks/use-game-basic-info-form'
import { useGameExternalSourceSearch } from '../../hooks/use-game-external-source-search'
import { GameExternalSourceResults } from './game-external-source-results'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

type GameExternalSourceDialogProps = {
  open: boolean
  initialKeyword: string
  existingRows: ExternalSourceRow[]
  onOpenChange: (open: boolean) => void
  onSelect: (provider: string, externalId: string) => void
}

function GameExternalSourceDialogBody({
  initialKeyword,
  existingRows,
  onClose,
  onSelect,
}: Omit<GameExternalSourceDialogProps, 'open' | 'onOpenChange'> & { onClose: () => void }) {
  const existingProviders = useMemo(() => existingRows.map((row) => row.provider), [existingRows])
  const existingKeySet = useMemo(
    () =>
      new Set(
        existingRows
          .filter((row) => row.provider.trim() && row.externalId.trim())
          .map((row) => `${row.provider.trim().toLowerCase()}:${row.externalId.trim()}`),
      ),
    [existingRows],
  )
  const searchState = useGameExternalSourceSearch({
    open: true,
    initialKeyword,
    existingProviders,
  })
  const currentConfig = searchState.providers.find((item) => item.value === searchState.provider)
  const handleChoose = (externalId: string) => {
    const trimmed = externalId.trim()
    if (!trimmed || !searchState.provider) return
    onSelect(searchState.provider, trimmed)
    onClose()
  }

  return (
    <DialogContent
      aria-describedby={undefined}
      className="flex max-h-[85dvh] flex-col gap-4 overflow-hidden sm:max-w-xl"
    >
      <DialogHeader>
        <DialogTitle>添加外部数据源 ID</DialogTitle>
      </DialogHeader>

      <div className="flex flex-col gap-2">
        <div className="grid gap-2 sm:grid-cols-[10rem_minmax(0,1fr)_auto]">
          <Select value={searchState.provider} onValueChange={searchState.setProvider}>
            <SelectTrigger className="w-full" aria-label="选择数据源">
              <SelectValue placeholder="选择数据源" />
            </SelectTrigger>
            <SelectContent>
              {searchState.providers.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            aria-label="搜索关键字"
            value={searchState.keyword}
            placeholder="输入游戏名称搜索"
            onChange={(e) => searchState.setKeyword(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return
              e.preventDefault()
              searchState.search()
            }}
          />
          <Button
            type="button"
            variant="outline"
            disabled={
              !searchState.provider || searchState.results.isFetching || !searchState.keyword.trim()
            }
            onClick={searchState.search}
          >
            <SearchIcon className="size-4" />
            搜索
          </Button>
        </div>

        <div className="flex gap-2">
          <Input
            aria-label="直接输入数据源 ID"
            value={searchState.manualId}
            placeholder={
              currentConfig
                ? `直接输入 ${currentConfig.label} ID（${currentConfig.placeholder}）`
                : '直接输入数据源 ID'
            }
            onChange={(e) => searchState.setManualId(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' || !searchState.manualId.trim()) return
              e.preventDefault()
              handleChoose(searchState.manualId)
            }}
          />
          <Button
            type="button"
            variant="outline"
            disabled={!searchState.provider || !searchState.manualId.trim()}
            onClick={() => handleChoose(searchState.manualId)}
          >
            直接添加
          </Button>
        </div>
      </div>

      <GameExternalSourceResults
        provider={searchState.provider}
        items={searchState.results.data?.items ?? []}
        isFetching={searchState.results.isFetching}
        isError={searchState.results.isError}
        hasSearched={searchState.hasSearched}
        existingKeySet={existingKeySet}
        onChoose={handleChoose}
      />

      {searchState.hasPrevious || searchState.hasNext ? (
        <DialogFooter className="items-center sm:justify-between">
          <div className="text-muted-foreground text-xs tabular-nums">
            第 {searchState.page + 1} / {searchState.totalPages} 页
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={
                !searchState.provider || searchState.results.isFetching || !searchState.hasPrevious
              }
              onClick={() => searchState.changePage(-1)}
            >
              上一页
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={
                !searchState.provider || searchState.results.isFetching || !searchState.hasNext
              }
              onClick={() => searchState.changePage(1)}
            >
              下一页
            </Button>
          </div>
        </DialogFooter>
      ) : null}
    </DialogContent>
  )
}

export function GameExternalSourceDialog({
  open,
  onOpenChange,
  ...rest
}: GameExternalSourceDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open ? <GameExternalSourceDialogBody {...rest} onClose={() => onOpenChange(false)} /> : null}
    </Dialog>
  )
}
