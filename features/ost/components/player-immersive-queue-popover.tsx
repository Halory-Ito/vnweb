'use client'

import { ListMusic } from 'lucide-react'
import { useRef, useState } from 'react'

import { PlayerQueue } from './player-queue'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'

import type { PlayerFormId } from '../lib/player-forms'
import type { OstSongItem } from '@/types'

type PlayerImmersiveQueuePopoverProps = {
  items: OstSongItem[]
  currentSongId: number
  isPlaying: boolean
  form?: PlayerFormId
  onSelect: (song: OstSongItem) => void
  onOpenChange?: (open: boolean) => void
}

export function PlayerImmersiveQueuePopover({
  items,
  currentSongId,
  isPlaying,
  form = 'classic',
  onSelect,
  onOpenChange,
}: PlayerImmersiveQueuePopoverProps) {
  const triggerRef = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [portalContainer, setPortalContainer] = useState<HTMLElement | null>(null)
  const isLiquid = form === 'liquid-glass'

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      setPortalContainer(
        triggerRef.current?.closest<HTMLElement>('[data-slot="dialog-content"]') ?? null,
      )
    }
    setOpen(nextOpen)
    onOpenChange?.(nextOpen)
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          ref={triggerRef}
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="播放列表"
          aria-pressed={open}
          title="播放列表"
          className={cn(
            'rounded-full transition-colors',
            isLiquid
              ? open
                ? 'bg-foreground/12 text-foreground hover:bg-foreground/15 dark:bg-white/18 dark:text-white dark:hover:bg-white/25'
                : 'text-foreground/75 hover:bg-foreground/10 hover:text-foreground dark:text-white/80 dark:hover:bg-white/15 dark:hover:text-white'
              : open
                ? 'bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary'
                : 'text-muted-foreground hover:text-foreground',
          )}
        >
          <ListMusic className="size-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        container={portalContainer ?? undefined}
        side="top"
        align="end"
        sideOffset={10}
        className="bg-popover/90 z-[60] w-[min(calc(100vw-2rem),20rem)] rounded-2xl p-1.5 shadow-xl backdrop-blur-2xl"
      >
        <div className="border-border/50 flex items-center justify-between border-b px-2.5 py-1.5">
          <span className="text-xs font-semibold">播放列表</span>
          <span className="text-muted-foreground text-xs tabular-nums">{items.length}</span>
        </div>
        <PlayerQueue
          items={items}
          currentSongId={currentSongId}
          isPlaying={isPlaying}
          onSelect={onSelect}
          variant="compact"
        />
      </PopoverContent>
    </Popover>
  )
}
