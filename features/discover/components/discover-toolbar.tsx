'use client'

import { DiscoverFilterSheet } from './discover-filter-sheet'
import { DiscoverSearchField } from './discover-search-field'
import { DiscoverViewModeToggle } from './discover-view-mode-toggle'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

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
  return (
    <section aria-label="外部游戏库检索" className="flex items-center justify-between gap-2">
      <Select
        value={provider}
        onValueChange={(value) => onProviderChange(value as DiscoverProvider)}
      >
        <SelectTrigger className="w-32 shrink-0 sm:w-36" aria-label="数据源平台">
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

      <div className="flex min-w-0 flex-1 items-center justify-end gap-2">
        <DiscoverSearchField
          searchInput={searchInput}
          onSearchInputChange={onSearchInputChange}
          onClearSearch={onClearSearch}
        />

        <DiscoverFilterSheet
          provider={provider}
          sort={sort}
          sortOptions={sortOptions}
          filters={filters}
          activeFilterCount={activeFilterCount}
          onApply={onApplyQuery}
        />

        <DiscoverViewModeToggle
          noImageMode={noImageMode}
          isSettingsLoading={isSettingsLoading}
          onNoImageModeChange={onNoImageModeChange}
        />
      </div>
    </section>
  )
}
