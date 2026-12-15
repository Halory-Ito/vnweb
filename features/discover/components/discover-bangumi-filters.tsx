'use client'

import { PlusIcon } from 'lucide-react'
import { useState } from 'react'

import { BANGUMI_META_TAGS, BANGUMI_PRESET_TAGS } from '../lib/discover-config'
import { DiscoverDateRangeFields, DiscoverSelectedTags } from './discover-filter-fields'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

import type { DiscoverFilters } from '../types'

type DiscoverBangumiFiltersProps = {
  filters: DiscoverFilters
  onChange: (next: DiscoverFilters) => void
}

export function DiscoverBangumiFilters({ filters, onChange }: DiscoverBangumiFiltersProps) {
  const [customTag, setCustomTag] = useState('')

  const toggleMetaTag = (tag: string) => {
    const exists = filters.metaTags.includes(tag)
    const nextMetaTags = exists
      ? filters.metaTags.filter((item) => item !== tag)
      : [...filters.metaTags, tag]
    onChange({ ...filters, metaTags: nextMetaTags })
  }

  const toggleUserTag = (name: string) => {
    const trimmed = name.trim()
    if (!trimmed) return
    const exists = filters.tags.some((item) => item.id === trimmed)
    const nextTags = exists
      ? filters.tags.filter((item) => item.id !== trimmed)
      : [...filters.tags, { id: trimmed, name: trimmed }]
    onChange({ ...filters, tags: nextTags })
  }

  const handleAddCustomTag = () => {
    const trimmed = customTag.trim()
    if (!trimmed) return
    if (!filters.tags.some((item) => item.id === trimmed)) {
      onChange({ ...filters, tags: [...filters.tags, { id: trimmed, name: trimmed }] })
    }
    setCustomTag('')
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>公共标签</Label>
        <div className="flex flex-wrap gap-1.5">
          {BANGUMI_META_TAGS.map((tag) => {
            const active = filters.metaTags.includes(tag)
            return (
              <Button
                key={tag}
                type="button"
                variant={active ? 'default' : 'outline'}
                size="sm"
                aria-pressed={active}
                onClick={() => toggleMetaTag(tag)}
                className="h-7 px-2.5 text-xs"
              >
                {tag}
              </Button>
            )
          })}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="bgm-custom-tag">用户标签</Label>
        <div className="flex gap-2">
          <Input
            id="bgm-custom-tag"
            value={customTag}
            onChange={(event) => setCustomTag(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                handleAddCustomTag()
              }
            }}
            placeholder="输入标签后回车添加"
          />
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="添加标签"
            onClick={handleAddCustomTag}
          >
            <PlusIcon className="size-4" aria-hidden="true" />
          </Button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {BANGUMI_PRESET_TAGS.map((tag) => {
            const active = filters.tags.some((item) => item.id === tag)
            return (
              <Button
                key={tag}
                type="button"
                variant={active ? 'default' : 'outline'}
                size="sm"
                aria-pressed={active}
                onClick={() => toggleUserTag(tag)}
                className="h-7 px-2.5 text-xs"
              >
                {tag}
              </Button>
            )
          })}
        </div>

        <DiscoverSelectedTags tags={filters.tags} onRemove={(tag) => toggleUserTag(tag.id)} />
      </div>

      <DiscoverDateRangeFields
        idPrefix="bgm"
        dateFrom={filters.dateFrom}
        dateTo={filters.dateTo}
        onDateFromChange={(dateFrom) => onChange({ ...filters, dateFrom })}
        onDateToChange={(dateTo) => onChange({ ...filters, dateTo })}
      />

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="bgm-min-rating">最低评分 (1-10)</Label>
          <Input
            id="bgm-min-rating"
            type="number"
            min={1}
            max={10}
            step={0.1}
            value={filters.minRating}
            onChange={(event) => onChange({ ...filters, minRating: event.target.value })}
            placeholder="例如 7.5"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="bgm-max-rating">最高评分 (1-10)</Label>
          <Input
            id="bgm-max-rating"
            type="number"
            min={1}
            max={10}
            step={0.1}
            value={filters.maxRating}
            onChange={(event) => onChange({ ...filters, maxRating: event.target.value })}
            placeholder="例如 10"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="bgm-min-rank">起始排名</Label>
          <Input
            id="bgm-min-rank"
            type="number"
            min={1}
            value={filters.minRank}
            onChange={(event) => onChange({ ...filters, minRank: event.target.value })}
            placeholder="例如 1"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="bgm-max-rank">截止排名</Label>
          <Input
            id="bgm-max-rank"
            type="number"
            min={1}
            value={filters.maxRank}
            onChange={(event) => onChange({ ...filters, maxRank: event.target.value })}
            placeholder="例如 500"
          />
        </div>
      </div>
    </div>
  )
}
