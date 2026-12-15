'use client'

import { useQuery } from '@tanstack/react-query'
import { DownloadIcon, Link2Icon, SearchIcon, XIcon } from 'lucide-react'
import { useEffect, useState } from 'react'

import { resolveGameIdApi } from '@/api/game'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group'
import { BusyLabel } from '@/components/ui/loading'
import { Skeleton } from '@/components/ui/skeleton'

import type { DiscoverItem } from '../types'

type DiscoverImportDialogProps = {
  item: DiscoverItem | null
  busy: boolean
  onOpenChange: (open: boolean) => void
  onImportNew: (item: DiscoverItem) => void
  onBindExisting: (item: DiscoverItem, localGameId: number, localGameTitle: string) => Promise<void>
}

export function DiscoverImportDialog({
  item,
  busy,
  onOpenChange,
  onImportNew,
  onBindExisting,
}: DiscoverImportDialogProps) {
  const [searchInput, setSearchInput] = useState('')
  const [debouncedKeyword, setDebouncedKeyword] = useState('')

  useEffect(() => {
    const initial = item?.title ?? ''
    setSearchInput(initial)
    setDebouncedKeyword(initial.trim())
  }, [item?.id, item?.provider, item?.title])

  useEffect(() => {
    const trimmed = searchInput.trim()
    const timer = window.setTimeout(() => setDebouncedKeyword(trimmed), 250)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  const localQuery = useQuery({
    queryKey: ['discover-local-bind-search', debouncedKeyword],
    queryFn: () => resolveGameIdApi(debouncedKeyword, { includeNsfw: true }),
    enabled: item !== null && debouncedKeyword.length > 0,
    staleTime: 30_000,
  })

  const candidates = localQuery.data ?? []

  return (
    <Dialog open={item !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        {item ? (
          <>
            <DialogHeader>
              <DialogTitle className="pr-6 leading-snug">{item.title}</DialogTitle>
              <DialogDescription className="sr-only">
                选择将外部游戏绑定到本地已有游戏，或编辑并导入新游戏到游戏库
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3">
              <InputGroup className="h-9">
                <InputGroupAddon>
                  <SearchIcon className="size-4" aria-hidden="true" />
                </InputGroupAddon>
                <InputGroupInput
                  type="search"
                  placeholder="搜索本地游戏库进行绑定"
                  aria-label="搜索本地游戏库进行绑定"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  className="[&::-webkit-search-cancel-button]:hidden"
                />
                {searchInput ? (
                  <InputGroupAddon align="inline-end">
                    <InputGroupButton
                      type="button"
                      size="icon-xs"
                      aria-label="清除搜索关键词"
                      onClick={() => setSearchInput('')}
                    >
                      <XIcon className="size-3.5" aria-hidden="true" />
                    </InputGroupButton>
                  </InputGroupAddon>
                ) : null}
              </InputGroup>

              <div className="max-h-64 space-y-1.5 overflow-y-auto">
                {!debouncedKeyword ? (
                  <p className="text-muted-foreground py-6 text-center text-sm">
                    输入游戏名称检索本地游戏库
                  </p>
                ) : localQuery.isLoading || localQuery.isFetching ? (
                  <div role="status" aria-label="检索本地游戏库" className="space-y-2 py-1">
                    {Array.from({ length: 3 }).map((_, index) => (
                      <Skeleton key={index} className="h-11 w-full rounded-md" />
                    ))}
                  </div>
                ) : candidates.length === 0 ? (
                  <p className="text-muted-foreground py-6 text-center text-sm">
                    本地游戏库中未找到匹配的游戏
                  </p>
                ) : (
                  candidates.map((candidate) => (
                    <div
                      key={candidate.id}
                      className="dark:border-input flex items-center justify-between gap-3 rounded-lg border px-3 py-2"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{candidate.title}</p>
                        {candidate.name && candidate.name !== candidate.title ? (
                          <p className="text-muted-foreground truncate text-xs">{candidate.name}</p>
                        ) : null}
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onClick={() => void onBindExisting(item, candidate.id, candidate.title)}
                        className="shrink-0 gap-1.5"
                      >
                        <Link2Icon className="size-3.5" aria-hidden="true" />
                        <span>绑定</span>
                      </Button>
                    </div>
                  ))
                )}
              </div>
            </div>

            <DialogFooter className="flex-row justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => onOpenChange(false)}
              >
                取消
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => void onImportNew(item)}
              >
                {busy ? null : <DownloadIcon className="size-4" aria-hidden="true" />}
                <BusyLabel busy={busy}>编辑并导入新游戏</BusyLabel>
              </Button>
            </DialogFooter>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
