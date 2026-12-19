import { SlidersHorizontalIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Select,
  SelectTrigger,
  SelectItem,
  SelectContent,
  SelectValue,
} from '@/components/ui/select'
import { filterLabels } from '@/lib/image-filter-options'

import type { useImageFilters } from '../../hooks/use-image-filters'
import type { GameImageFilters } from '@/types'

export function ImageFilterPopover({
  filters,
  disabled,
  onApply,
}: {
  filters: ReturnType<typeof useImageFilters>
  disabled: boolean
  onApply: (filters?: GameImageFilters) => void
}) {
  const { fields, open, changeOpen, draft, update, count, apply, reset } = filters
  return (
    <Popover open={open} onOpenChange={changeOpen} modal>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline">
          <SlidersHorizontalIcon />
          筛选{count > 0 ? ' (' + count + ')' : ''}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="max-h-[var(--radix-popover-content-available-height)] w-96 max-w-[calc(100vw-2rem)] overflow-y-auto"
      >
        <form
          className="grid grid-cols-2 gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            event.stopPropagation()
            onApply(apply())
          }}
        >
          {fields.map(([key, choices]) => (
            <div className="grid min-w-0 gap-1.5 text-sm" key={key}>
              {key === 'resolution' && draft.exact && draft.resolution
                ? '精确分辨率'
                : filterLabels[key]}
              {key === 'since' ? (
                <Input
                  type="date"
                  aria-label={filterLabels[key]}
                  value={draft[key] ?? ''}
                  onChange={(event) => update(key, event.target.value)}
                />
              ) : (
                <Select value={draft[key] || 'any'} onValueChange={(value) => update(key, value)}>
                  <SelectTrigger aria-label={filterLabels[key]} className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="any">
                      {key === 'order' ? '默认' : key === 'exact' ? '最低尺寸' : '不限'}
                    </SelectItem>
                    {Object.entries(choices).map(([value, name]) => (
                      <SelectItem key={value} value={value}>
                        {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
          ))}
          {draft.resolution === 'custom' &&
            (['width', 'height'] as const).map((key) => (
              <Input
                key={key}
                type="number"
                required
                min={1}
                max={100000}
                placeholder={key === 'width' ? '最小宽度' : '最小高度'}
                aria-label={key === 'width' ? '最小宽度' : '最小高度'}
                value={draft[key] ?? ''}
                onChange={(event) => update(key, event.target.value)}
              />
            ))}
          <Button type="button" variant="outline" onClick={reset}>
            重置
          </Button>
          <Button type="submit" variant="outline" disabled={disabled}>
            应用并搜索
          </Button>
        </form>
      </PopoverContent>
    </Popover>
  )
}
