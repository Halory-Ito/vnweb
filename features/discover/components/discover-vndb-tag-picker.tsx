'use client'

import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'

import { searchVndbTagsApi } from '../discover-api'
import { VNDB_PRESET_TAGS } from '../lib/discover-config'
import { DiscoverSelectedTags } from './discover-filter-fields'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

import type { DiscoverTagOption } from '../types'

type DiscoverVndbTagPickerProps = {
  selectedTags: DiscoverTagOption[]
  onToggle: (tag: DiscoverTagOption) => void
}

export function DiscoverVndbTagPicker({ selectedTags, onToggle }: DiscoverVndbTagPickerProps) {
  const [tagInput, setTagInput] = useState('')
  const [debouncedTag, setDebouncedTag] = useState('')

  useEffect(() => {
    const trimmed = tagInput.trim()
    const timer = window.setTimeout(() => setDebouncedTag(trimmed), 300)
    return () => window.clearTimeout(timer)
  }, [tagInput])

  const tagQuery = useQuery({
    queryKey: ['discover-vndb-tags', debouncedTag],
    queryFn: () => searchVndbTagsApi(debouncedTag),
    enabled: debouncedTag.length > 0,
    staleTime: 5 * 60_000,
  })

  return (
    <div className="space-y-2">
      <Label htmlFor="vndb-tag-search">标签</Label>
      <Input
        id="vndb-tag-search"
        value={tagInput}
        onChange={(event) => setTagInput(event.target.value)}
        placeholder="搜索 VNDB 标签（英文，如 mystery）"
      />
      {debouncedTag && (tagQuery.data?.length ?? 0) > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {tagQuery.data!.map((tag) => {
            const active = selectedTags.some((item) => item.id === tag.id)
            return (
              <Button
                key={tag.id}
                type="button"
                variant={active ? 'default' : 'outline'}
                size="sm"
                aria-pressed={active}
                onClick={() => onToggle(tag)}
                className="h-7 px-2.5 text-xs"
              >
                {tag.name}
              </Button>
            )
          })}
        </div>
      ) : null}

      <div className="flex flex-wrap gap-1.5">
        {VNDB_PRESET_TAGS.map((tag) => {
          const active = selectedTags.some((item) => item.id === tag.id)
          return (
            <Button
              key={tag.id}
              type="button"
              variant={active ? 'default' : 'outline'}
              size="sm"
              aria-pressed={active}
              onClick={() => onToggle(tag)}
              className="h-7 px-2.5 text-xs"
            >
              {tag.name}
            </Button>
          )
        })}
      </div>

      <DiscoverSelectedTags tags={selectedTags} onRemove={onToggle} />
    </div>
  )
}
