'use client'

import { FilterIcon } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { GameHeaderSelectFilter } from '@/features/game'

export type LibraryGameFilterField = {
  label: string
  value: string
  options: Array<{ value: string; label: string }>
  onChange: (value: string) => void
}

export type LibraryGameFilterProps = {
  activeCount: number
  fields: LibraryGameFilterField[]
}

export default function LibraryGameFilter({ activeCount, fields }: LibraryGameFilterProps) {
  const label = activeCount ? `筛选游戏（已选 ${activeCount} 项）` : '筛选游戏'

  return (
    <Popover>
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="relative shrink-0"
              aria-label={label}
            >
              <FilterIcon aria-hidden="true" />
              {activeCount > 0 ? (
                <Badge
                  variant="outline"
                  className="absolute -top-1.5 -right-1.5 h-4 min-w-4 px-1 py-0 text-[10px] tabular-nums"
                >
                  {activeCount}
                </Badge>
              ) : null}
            </Button>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent>筛选</TooltipContent>
      </Tooltip>
      <PopoverContent align="end" className="flex w-64 max-w-[calc(100vw-1.5rem)] flex-col gap-2">
        {fields.map((field) => (
          <GameHeaderSelectFilter key={field.label} {...field} />
        ))}
      </PopoverContent>
    </Popover>
  )
}
