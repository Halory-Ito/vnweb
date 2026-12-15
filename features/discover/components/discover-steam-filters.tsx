'use client'

import {
  STEAM_LANG_OPTIONS,
  STEAM_PLATFORM_OPTIONS,
  STEAM_PRESET_TAGS,
} from '../lib/discover-config'
import { DiscoverSelectField } from './discover-filter-fields'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'

import type { DiscoverFilters, DiscoverTagOption } from '../types'

type DiscoverSteamFiltersProps = {
  filters: DiscoverFilters
  onChange: (next: DiscoverFilters) => void
}

export function DiscoverSteamFilters({ filters, onChange }: DiscoverSteamFiltersProps) {
  const toggleTag = (tag: DiscoverTagOption) => {
    const exists = filters.tags.some((item) => item.id === tag.id)
    const nextTags = exists
      ? filters.tags.filter((item) => item.id !== tag.id)
      : [...filters.tags, tag]
    onChange({ ...filters, tags: nextTags })
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>标签</Label>
        <div className="flex flex-wrap gap-1.5">
          {STEAM_PRESET_TAGS.map((tag) => {
            const active = filters.tags.some((item) => item.id === tag.id)
            return (
              <Button
                key={tag.id}
                type="button"
                variant={active ? 'default' : 'outline'}
                size="sm"
                aria-pressed={active}
                onClick={() => toggleTag(tag)}
                className="h-7 px-2.5 text-xs"
              >
                {tag.name}
              </Button>
            )
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <DiscoverSelectField
          label="支持语言"
          allLabel="全部语言"
          value={filters.lang}
          options={STEAM_LANG_OPTIONS}
          onChange={(lang) => onChange({ ...filters, lang })}
        />
        <DiscoverSelectField
          label="操作系统"
          allLabel="全部系统"
          value={filters.platform}
          options={STEAM_PLATFORM_OPTIONS}
          onChange={(platform) => onChange({ ...filters, platform })}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="steam-min-votes">最低评价人数</Label>
        <Input
          id="steam-min-votes"
          type="number"
          min={0}
          step={100}
          value={filters.minVotes}
          onChange={(event) => onChange({ ...filters, minVotes: event.target.value })}
          placeholder="例如 500"
        />
      </div>

      <div className="space-y-3 pt-1">
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="steam-specials" className="cursor-pointer">
            仅看特惠
          </Label>
          <Switch
            id="steam-specials"
            checked={filters.specials}
            onCheckedChange={(specials) => onChange({ ...filters, specials })}
          />
        </div>
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="steam-free-only" className="cursor-pointer">
            仅看免费游戏
          </Label>
          <Switch
            id="steam-free-only"
            checked={filters.freeOnly}
            onCheckedChange={(freeOnly) => onChange({ ...filters, freeOnly })}
          />
        </div>
      </div>
    </div>
  )
}
