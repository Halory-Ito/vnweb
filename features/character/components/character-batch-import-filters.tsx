'use client'

import { SearchIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  CHARACTER_IMPORT_BINDING_OPTIONS,
  CHARACTER_IMPORT_STATUS_OPTIONS,
  type CharacterImportBindingFilter,
  type CharacterImportStatusFilter,
} from '@/features/character/lib/character-format'

type CharacterBatchImportFiltersProps = {
  keyword: string
  bindingFilter: CharacterImportBindingFilter
  statusFilter: CharacterImportStatusFilter
  filteredCount: number
  selectedCount: number
  unimportedCount: number
  disabled: boolean
  onKeywordChange: (value: string) => void
  onBindingFilterChange: (value: CharacterImportBindingFilter) => void
  onStatusFilterChange: (value: CharacterImportStatusFilter) => void
  onSelectUnimported: () => void
  onSelectAllFiltered: () => void
  onClearSelection: () => void
}

export function CharacterBatchImportFilters({
  keyword,
  bindingFilter,
  statusFilter,
  filteredCount,
  selectedCount,
  unimportedCount,
  disabled,
  onKeywordChange,
  onBindingFilterChange,
  onStatusFilterChange,
  onSelectUnimported,
  onSelectAllFiltered,
  onClearSelection,
}: CharacterBatchImportFiltersProps) {
  const filterSelects = [
    {
      label: '按数据源关联状态筛选',
      value: bindingFilter,
      options: CHARACTER_IMPORT_BINDING_OPTIONS,
      onChange: (value: string) => onBindingFilterChange(value as CharacterImportBindingFilter),
    },
    {
      label: '按是否已有角色筛选',
      value: statusFilter,
      options: CHARACTER_IMPORT_STATUS_OPTIONS,
      onChange: (value: string) => onStatusFilterChange(value as CharacterImportStatusFilter),
    },
  ]

  const selectionButtons = [
    {
      key: 'unimported',
      label: `全选未导入 (${unimportedCount})`,
      disabled: disabled || unimportedCount === 0,
      onClick: onSelectUnimported,
    },
    {
      key: 'filtered',
      label: `全选当前 (${filteredCount})`,
      disabled: disabled || filteredCount === 0,
      onClick: onSelectAllFiltered,
    },
    {
      key: 'clear',
      label: '清空',
      disabled: disabled || selectedCount === 0,
      onClick: onClearSelection,
    },
  ]

  return (
    <>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Input
            className="pr-4 pl-10"
            placeholder="筛选要导入的游戏..."
            disabled={disabled}
            value={keyword}
            onChange={(event) => onKeywordChange(event.target.value)}
          />
          <SearchIcon className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2" />
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
          {filterSelects.map((filter) => (
            <Select
              key={filter.label}
              value={filter.value}
              disabled={disabled}
              onValueChange={filter.onChange}
            >
              <SelectTrigger className="w-full sm:w-32" aria-label={filter.label}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {filter.options.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {selectionButtons.map((action) => (
            <Button
              key={action.key}
              type="button"
              variant="outline"
              size="sm"
              disabled={action.disabled}
              onClick={action.onClick}
            >
              {action.label}
            </Button>
          ))}
        </div>
        <span className="text-muted-foreground text-xs tabular-nums">已选 {selectedCount} 款</span>
      </div>
    </>
  )
}
