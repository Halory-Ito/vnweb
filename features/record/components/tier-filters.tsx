import { SlidersHorizontalIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Popover, PopoverTrigger, PopoverContent, PopoverTitle } from '@/components/ui/popover'
import { useGameStatusNames } from '@/hooks/use-game-status-names'
import { getGamePlayStatusOptions } from '@/lib/game-status'

import type { useGameTiers } from '../hooks/use-game-tiers'

export default function TierFilters({
  filters: f,
}: {
  filters: ReturnType<typeof useGameTiers>['filters']
}) {
  const { data: names } = useGameStatusNames()
  const groups = [
    {
      name: '游戏库评分',
      value: f.rating,
      change: f.setRating,
      options: [
        ['rated', '已评分'],
        ['unrated', '未评分'],
      ],
    },
    {
      name: '游玩状态',
      value: f.status,
      change: f.setStatus,
      options: getGamePlayStatusOptions(names).map(({ value, label }) => [String(value), label]),
    },
  ]
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" className="h-9">
          <SlidersHorizontalIcon />
          筛选
          {f.count > 0 && (
            <span className="bg-primary text-primary-foreground rounded-full px-1.5 text-xs">
              {f.count}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 max-w-[calc(100vw-2rem)] space-y-4">
        <div className="flex items-center justify-between">
          <PopoverTitle>筛选待评价游戏</PopoverTitle>
          <Button
            size="sm"
            variant="ghost"
            disabled={!f.count}
            onClick={() => {
              f.setRating('all')
              f.setStatus('all')
            }}
          >
            重置
          </Button>
        </div>
        {groups.map((group) => (
          <fieldset key={group.name}>
            <legend className="text-muted-foreground mb-2 text-sm">{group.name}</legend>
            <div className="flex flex-wrap gap-2">
              {[['all', '全部'], ...group.options].map(([value, label]) => (
                <Button
                  key={value}
                  size="sm"
                  className="max-w-full"
                  variant={group.value === value ? 'default' : 'outline'}
                  aria-pressed={group.value === value}
                  onClick={() => group.change(value)}
                >
                  <span className="truncate">{label}</span>
                </Button>
              ))}
            </div>
          </fieldset>
        ))}
      </PopoverContent>
    </Popover>
  )
}
