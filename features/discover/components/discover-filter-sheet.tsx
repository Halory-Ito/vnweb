'use client'

import { SlidersHorizontalIcon } from 'lucide-react'
import { useState } from 'react'

import {
  createEmptyDiscoverFilters,
  getDefaultDiscoverSort,
  type DiscoverSortOption,
} from '../lib/discover-config'
import { DiscoverBangumiFilters } from './discover-bangumi-filters'
import { DiscoverSteamFilters } from './discover-steam-filters'
import { DiscoverVndbFilters } from './discover-vndb-filters'
import { DiscoverYmgalFilters } from './discover-ymgal-filters'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

import type { DiscoverFilters, DiscoverProvider, DiscoverSort } from '../types'

type DiscoverFilterSheetProps = {
  provider: DiscoverProvider
  sort: DiscoverSort
  sortOptions: DiscoverSortOption[]
  filters: DiscoverFilters
  activeFilterCount: number
  onApply: (nextSort: DiscoverSort, nextFilters: DiscoverFilters) => void
}

export function DiscoverFilterSheet({
  provider,
  sort,
  sortOptions,
  filters,
  activeFilterCount,
  onApply,
}: DiscoverFilterSheetProps) {
  const [open, setOpen] = useState(false)
  const [draftSort, setDraftSort] = useState<DiscoverSort>(sort)
  const [draftFilters, setDraftFilters] = useState<DiscoverFilters>(filters)

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      setDraftSort(sort)
      setDraftFilters(filters)
    }
    setOpen(nextOpen)
  }

  const handleReset = () => {
    const defaultSort = getDefaultDiscoverSort(provider)
    const empty = createEmptyDiscoverFilters(provider)
    setDraftSort(defaultSort)
    setDraftFilters(empty)
    onApply(defaultSort, empty)
    setOpen(false)
  }

  const handleConfirm = () => {
    onApply(draftSort, draftFilters)
    setOpen(false)
  }

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <Tooltip>
        <TooltipTrigger asChild>
          <SheetTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="relative"
              aria-label={
                activeFilterCount > 0 ? `检索，已启用 ${activeFilterCount} 项条件` : '检索'
              }
            >
              <SlidersHorizontalIcon aria-hidden="true" />
              {activeFilterCount > 0 ? (
                <Badge
                  variant="outline"
                  className="absolute -top-1.5 -right-1.5 h-4 min-w-4 px-1 py-0 text-[10px] tabular-nums"
                >
                  {activeFilterCount}
                </Badge>
              ) : null}
            </Button>
          </SheetTrigger>
        </TooltipTrigger>
        <TooltipContent>检索</TooltipContent>
      </Tooltip>

      <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-md">
        <SheetHeader className="border-b px-5 py-4">
          <SheetTitle>检索条件</SheetTitle>
          <SheetDescription className="sr-only">
            配置当前平台的排行榜排序与标签、日期、评分等筛选条件
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          <div className="space-y-2">
            <Label>排行榜 / 排序</Label>
            <div className="flex flex-wrap gap-2">
              {sortOptions.map((option) => {
                const active = option.value === draftSort
                return (
                  <Button
                    key={option.value}
                    type="button"
                    variant={active ? 'default' : 'outline'}
                    size="sm"
                    aria-pressed={active}
                    onClick={() => setDraftSort(option.value)}
                  >
                    {option.label}
                  </Button>
                )
              })}
            </div>
          </div>

          {provider === 'vndb' ? (
            <DiscoverVndbFilters filters={draftFilters} onChange={setDraftFilters} />
          ) : provider === 'bangumi' ? (
            <DiscoverBangumiFilters filters={draftFilters} onChange={setDraftFilters} />
          ) : provider === 'steam' ? (
            <DiscoverSteamFilters filters={draftFilters} onChange={setDraftFilters} />
          ) : (
            <DiscoverYmgalFilters filters={draftFilters} onChange={setDraftFilters} />
          )}
        </div>

        <SheetFooter className="flex-row justify-end gap-2 border-t px-5 py-3">
          <Button type="button" variant="outline" onClick={handleReset}>
            重置
          </Button>
          <Button type="button" variant="outline" onClick={handleConfirm}>
            应用检索
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
