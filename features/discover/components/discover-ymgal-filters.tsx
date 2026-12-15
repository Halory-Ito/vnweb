'use client'

import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'

import type { DiscoverFilters } from '../types'

type DiscoverYmgalFiltersProps = {
  filters: DiscoverFilters
  onChange: (next: DiscoverFilters) => void
}

export function DiscoverYmgalFilters({ filters, onChange }: DiscoverYmgalFiltersProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <Label htmlFor="ymgal-chinese-only" className="cursor-pointer">
          仅看有中文
        </Label>
        <Switch
          id="ymgal-chinese-only"
          checked={filters.lang === 'zh'}
          onCheckedChange={(checked) => onChange({ ...filters, lang: checked ? 'zh' : '' })}
        />
      </div>
    </div>
  )
}
