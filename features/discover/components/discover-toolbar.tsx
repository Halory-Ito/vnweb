'use client'

import { SearchIcon, XIcon } from 'lucide-react'
import { useState } from 'react'

import { DiscoverFilterSheet } from './discover-filter-sheet'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'

import type { DiscoverProviderOption, DiscoverSortOption } from '../lib/discover-config'
import type { DiscoverFilters, DiscoverProvider, DiscoverSort } from '../types'

type DiscoverToolbarProps = {
  providers: DiscoverProviderOption[]
  provider: DiscoverProvider
  sort: DiscoverSort
  sortOptions: DiscoverSortOption[]
  filters: DiscoverFilters
  activeFilterCount: number
  searchInput: string
  noImageMode: boolean
  isSettingsLoading: boolean
  onProviderChange: (provider: DiscoverProvider) => void
  onApplyQuery: (nextSort: DiscoverSort, nextFilters: DiscoverFilters) => void
  onSearchInputChange: (value: string) => void
  onClearSearch: () => void
  onNoImageModeChange: (checked: boolean) => void
}

export function DiscoverToolbar({
  providers,
  provider,
  sort,
  sortOptions,
  filters,
  activeFilterCount,
  searchInput,
  noImageMode,
  isSettingsLoading,
  onProviderChange,
  onApplyQuery,
  onSearchInputChange,
  onClearSearch,
  onNoImageModeChange,
}: DiscoverToolbarProps) {
  const [composition, setComposition] = useState<string | null>(null)

  return (
    <section
      aria-label="外部游戏库检索"
      className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"
    >
      <Select
        value={provider}
        onValueChange={(value) => onProviderChange(value as DiscoverProvider)}
      >
        <SelectTrigger className="w-36 shrink-0" aria-label="数据源平台">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {providers.map((item) => (
            <SelectItem key={item.id} value={item.id}>
              <span className="flex items-center gap-2">
                <img
                  src={item.logo}
                  alt=""
                  aria-hidden="true"
                  className="size-4 shrink-0 rounded-xs object-contain"
                />
                <span>{item.label}</span>
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <div className="flex flex-1 flex-wrap items-center gap-2 lg:justify-end">
        <div role="search" aria-label="检索外部游戏" className="min-w-0 flex-1 sm:max-w-72">
          <InputGroup className="h-9 min-w-0">
            <InputGroupAddon>
              <SearchIcon className="size-4" aria-hidden="true" />
            </InputGroupAddon>
            <InputGroupInput
              type="search"
              placeholder="检索外部游戏"
              aria-label="检索外部游戏"
              value={composition ?? searchInput}
              onCompositionStart={(event) => setComposition(event.currentTarget.value)}
              onCompositionEnd={(event) => {
                setComposition(null)
                onSearchInputChange(event.currentTarget.value)
              }}
              onChange={(event) =>
                composition === null
                  ? onSearchInputChange(event.target.value)
                  : setComposition(event.target.value)
              }
              className="[&::-webkit-search-cancel-button]:hidden"
            />
            {searchInput ? (
              <InputGroupAddon align="inline-end">
                <InputGroupButton
                  type="button"
                  size="icon-xs"
                  aria-label="清除检索关键词"
                  onClick={() => {
                    setComposition(null)
                    onClearSearch()
                  }}
                >
                  <XIcon className="size-3.5" aria-hidden="true" />
                </InputGroupButton>
              </InputGroupAddon>
            ) : null}
          </InputGroup>
        </div>

        <DiscoverFilterSheet
          provider={provider}
          sort={sort}
          sortOptions={sortOptions}
          filters={filters}
          activeFilterCount={activeFilterCount}
          onApply={onApplyQuery}
        />

        <div className="flex h-9 items-center gap-2 px-1">
          {isSettingsLoading ? (
            <Skeleton className="h-5 w-24 rounded-full" aria-label="加载无图模式设置" />
          ) : (
            <>
              <Switch
                id="discover-no-image-mode"
                checked={noImageMode}
                onCheckedChange={onNoImageModeChange}
              />
              <Label htmlFor="discover-no-image-mode" className="cursor-pointer whitespace-nowrap">
                无图模式
              </Label>
            </>
          )}
        </div>
      </div>
    </section>
  )
}
