'use client'

import { Check, ChevronDown, MonitorUpIcon, Plus } from 'lucide-react'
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
import { Spinner } from '@/components/ui/spinner'
import { cn } from '@/lib/utils'

type GameOption = { id: string | number; originalTitle?: string } & (
  | { title: string }
  | { label: string }
)
function gameTitle(game: GameOption) {
  return ('label' in game ? game.label : game.title) || game.originalTitle || '游戏 #' + game.id
}

export const GameSelect = memo(function GameSelect({
  id,
  addButton = false,
  startButton = false,
  disabled,
  loading,
  className,
  placeholder = '请选择游戏',
  unlinkedLabel,
  games,
  value,
  onChange,
}: {
  addButton?: boolean
  startButton?: boolean
  id?: string
  disabled?: boolean
  loading?: boolean
  className?: string
  placeholder?: string
  unlinkedLabel?: string
  games: readonly GameOption[]
  value: string
  onChange: (id: string) => void
}) {
  const [open, setOpen] = useState(false)
  const selected = games.find((game) => String(game.id) === value)
  function select(id: string) {
    onChange(id)
    setOpen(false)
  }
  return (
    <Popover open={open} onOpenChange={setOpen} modal>
      <PopoverTrigger asChild>
        <Button
          type="button"
          id={id}
          disabled={disabled || loading}
          aria-label={selected ? placeholder + '：' + gameTitle(selected) : placeholder}
          variant="outline"
          role="combobox"
          aria-expanded={open}
          title={addButton ? placeholder : undefined}
          size={addButton ? 'icon' : 'default'}
          className={cn(
            addButton
              ? 'size-9'
              : startButton
                ? 'h-9'
                : 'h-9 w-full min-w-0 justify-between font-normal',
            className,
          )}
        >
          {startButton ? (
            <>
              <MonitorUpIcon />
              {placeholder}
            </>
          ) : addButton ? (
            loading ? (
              <Spinner />
            ) : (
              <Plus />
            )
          ) : (
            <>
              <span className="truncate">
                {loading ? (
                  <Spinner aria-label="加载游戏列表中" />
                ) : selected ? (
                  gameTitle(selected)
                ) : (
                  (unlinkedLabel ?? placeholder)
                )}
              </span>
              <ChevronDown className="text-muted-foreground size-4" />
            </>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align={addButton || startButton ? 'end' : 'start'}
        className={
          addButton ? 'w-80 max-w-[calc(100vw-2rem)] p-0' : 'w-(--radix-popover-trigger-width) p-0'
        }
      >
        <Command>
          <CommandInput placeholder="搜索游戏名称" aria-label="搜索游戏名称" />
          <CommandList className="max-h-[min(18rem,calc(var(--radix-popover-content-available-height)-3rem))] overscroll-contain">
            <CommandEmpty>未找到匹配的游戏</CommandEmpty>
            {unlinkedLabel && (
              <CommandItem value="0" keywords={[unlinkedLabel]} onSelect={() => select('0')}>
                {unlinkedLabel}
                {value === '0' && <Check className="ml-auto size-4 shrink-0" />}
              </CommandItem>
            )}
            {games.map((game) => (
              <CommandItem
                key={game.id}
                value={String(game.id)}
                keywords={[gameTitle(game), game.originalTitle ?? '']}
                onSelect={() => select(String(game.id))}
              >
                <span className="min-w-0 truncate">{gameTitle(game)}</span>
                {String(game.id) === value && <Check className="ml-auto size-4 shrink-0" />}
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
})
