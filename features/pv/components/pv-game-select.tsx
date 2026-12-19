import { Check, ChevronDown } from 'lucide-react'
import { memo, useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover'

import type { GameOption } from '../types'

export const PvGameSelect = memo(function PvGameSelect({
  games,
  value,
  onChange,
}: {
  games: GameOption[]
  value: string
  onChange: (id: string) => void
}) {
  const [open, setOpen] = useState(false)
  const selected = games.find((game) => game.id === value)
  return (
    <Popover open={open} onOpenChange={setOpen} modal>
      <PopoverTrigger asChild>
        <Button
          type="button"
          id="pv-game"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="h-9 w-full min-w-0 justify-between font-normal"
        >
          <span className="truncate">{selected?.label ?? '请选择游戏'}</span>
          <ChevronDown className="text-muted-foreground size-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-(--radix-popover-trigger-width) p-0">
        <Command>
          <CommandInput placeholder="搜索游戏名称" aria-label="搜索游戏名称" />
          <CommandList className="max-h-[min(18rem,calc(var(--radix-popover-content-available-height)-3rem))] overscroll-contain">
            <CommandEmpty>未找到匹配的游戏</CommandEmpty>
            {games.map((game) => (
              <CommandItem
                key={game.id}
                value={game.id}
                keywords={[game.label]}
                onSelect={() => {
                  onChange(game.id)
                  setOpen(false)
                }}
              >
                <span className="min-w-0 truncate">{game.label}</span>
                {game.id === value && <Check className="ml-auto size-4 shrink-0" />}
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
})
