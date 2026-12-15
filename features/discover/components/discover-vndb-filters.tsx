'use client'

import {
  VNDB_DEVSTATUS_OPTIONS,
  VNDB_LANG_OPTIONS,
  VNDB_LENGTH_OPTIONS,
  VNDB_PLATFORM_OPTIONS,
} from '../lib/discover-config'
import { DiscoverDateRangeFields, DiscoverSelectField } from './discover-filter-fields'
import { DiscoverVndbTagPicker } from './discover-vndb-tag-picker'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

import type { DiscoverFilters, DiscoverTagOption } from '../types'

type DiscoverVndbFiltersProps = {
  filters: DiscoverFilters
  onChange: (next: DiscoverFilters) => void
}

export function DiscoverVndbFilters({ filters, onChange }: DiscoverVndbFiltersProps) {
  const toggleTag = (tag: DiscoverTagOption) => {
    const exists = filters.tags.some((item) => item.id === tag.id)
    const nextTags = exists
      ? filters.tags.filter((item) => item.id !== tag.id)
      : [...filters.tags, tag]
    onChange({ ...filters, tags: nextTags })
  }

  return (
    <div className="space-y-4">
      <DiscoverVndbTagPicker selectedTags={filters.tags} onToggle={toggleTag} />

      <div className="grid grid-cols-2 gap-3">
        <DiscoverSelectField
          label="支持语言"
          allLabel="全部语言"
          value={filters.lang}
          options={VNDB_LANG_OPTIONS}
          onChange={(lang) => onChange({ ...filters, lang })}
        />
        <DiscoverSelectField
          label="原语言"
          allLabel="全部"
          value={filters.olang}
          options={VNDB_LANG_OPTIONS}
          onChange={(olang) => onChange({ ...filters, olang })}
        />
        <DiscoverSelectField
          label="运行平台"
          allLabel="全部平台"
          value={filters.platform}
          options={VNDB_PLATFORM_OPTIONS}
          onChange={(platform) => onChange({ ...filters, platform })}
        />
        <DiscoverSelectField
          label="游玩时长"
          allLabel="全部时长"
          value={filters.length}
          options={VNDB_LENGTH_OPTIONS}
          onChange={(length) => onChange({ ...filters, length })}
        />
        <DiscoverSelectField
          label="开发状态"
          allLabel="全部状态"
          value={filters.devstatus}
          options={VNDB_DEVSTATUS_OPTIONS}
          onChange={(devstatus) => onChange({ ...filters, devstatus })}
        />
        <div className="space-y-2">
          <Label htmlFor="vndb-min-rating">最低评分 (1-10)</Label>
          <Input
            id="vndb-min-rating"
            type="number"
            min={1}
            max={10}
            step={0.1}
            value={filters.minRating}
            onChange={(event) => onChange({ ...filters, minRating: event.target.value })}
            placeholder="例如 7.5"
          />
        </div>
      </div>

      <DiscoverDateRangeFields
        idPrefix="vndb"
        dateFrom={filters.dateFrom}
        dateTo={filters.dateTo}
        onDateFromChange={(dateFrom) => onChange({ ...filters, dateFrom })}
        onDateToChange={(dateTo) => onChange({ ...filters, dateTo })}
      />

      <div className="space-y-2">
        <Label htmlFor="vndb-min-votes">最低评价人数</Label>
        <Input
          id="vndb-min-votes"
          type="number"
          min={0}
          step={10}
          value={filters.minVotes}
          onChange={(event) => onChange({ ...filters, minVotes: event.target.value })}
          placeholder="例如 100"
        />
      </div>
    </div>
  )
}
