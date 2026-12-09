import { FilterIcon, SearchIcon } from 'lucide-react'
import { useRef } from 'react'

import { Button } from '@/components/ui/button'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

import type { RecordActivityFilter } from '../lib/record-activity'

const FILTER_LABELS: Record<RecordActivityFilter, string> = {
  all: '全部记录',
  session: '游玩记录',
  status: '状态变更',
  added: '入库记录',
}

type RecordTimelineFiltersProps = {
  kind: RecordActivityFilter
  onKindChange: (kind: RecordActivityFilter) => void
  keyword: string
  onKeywordChange: (keyword: string, isComposing?: boolean) => void
  onKeywordCompositionStart: () => void
  isFiltered: boolean
}

export function RecordTimelineFilters({
  kind,
  onKindChange,
  keyword,
  onKeywordChange,
  onKeywordCompositionStart,
  isFiltered,
}: RecordTimelineFiltersProps) {
  const isComposing = useRef(false)

  return (
    <Popover
      onOpenChange={(open) => {
        if (!open) isComposing.current = false
      }}
    >
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          aria-label={isFiltered ? '筛选时间线（已启用）' : '筛选时间线'}
          title="筛选时间线"
          data-active={isFiltered}
          className="data-[active=true]:bg-primary/15 data-[active=true]:text-primary data-[active=true]:hover:bg-primary/20 data-[active=true]:hover:text-primary dark:data-[active=true]:bg-primary/15 dark:data-[active=true]:hover:bg-primary/20"
        >
          <FilterIcon aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        aria-label="时间线筛选"
        className="flex max-w-[calc(100vw-1.5rem)] flex-col gap-2 p-3"
      >
        <Select value={kind} onValueChange={(value) => onKindChange(value as RecordActivityFilter)}>
          <SelectTrigger aria-label="记录类型" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="start">
            {Object.entries(FILTER_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <InputGroup>
          <InputGroupAddon>
            <SearchIcon aria-hidden="true" />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            aria-label="搜索游戏"
            placeholder="搜索游戏名称"
            value={keyword}
            onChange={(event) => onKeywordChange(event.currentTarget.value, isComposing.current)}
            onCompositionStart={() => {
              isComposing.current = true
              onKeywordCompositionStart()
            }}
            onCompositionEnd={(event) => {
              isComposing.current = false
              onKeywordChange(event.currentTarget.value)
            }}
          />
        </InputGroup>
      </PopoverContent>
    </Popover>
  )
}
