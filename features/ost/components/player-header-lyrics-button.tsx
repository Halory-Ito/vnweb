'use client'

import { useAtom, useAtomValue, useSetAtom } from 'jotai'
import { Captions, PanelBottomClose } from 'lucide-react'

import { floatingPlayerHiddenAtom, headerLyricsEnabledAtom } from '../lib/header-lyrics'
import { Button } from '@/components/ui/button'
import { headerHiddenAtom } from '@/hooks/use-layout-visibility'
import { cn } from '@/lib/utils'

import type { PlayerFormId } from '../lib/player-forms'

type PlayerHeaderLyricsButtonProps = {
  form?: PlayerFormId
  size?: 'sm' | 'xs'
}

export function PlayerHeaderLyricsButton({
  form = 'classic',
  size = 'sm',
}: PlayerHeaderLyricsButtonProps) {
  const [enabled, setEnabled] = useAtom(headerLyricsEnabledAtom)
  const setFloatingHidden = useSetAtom(floatingPlayerHiddenAtom)
  const headerHidden = useAtomValue(headerHiddenAtom)
  const isLiquid = form === 'liquid-glass'

  const inactiveClass = isLiquid
    ? 'rounded-full text-foreground/75 hover:bg-foreground/10 hover:text-foreground dark:text-white/80 dark:hover:bg-white/15 dark:hover:text-white'
    : 'rounded-full text-muted-foreground hover:text-foreground'
  const activeClass = isLiquid
    ? 'rounded-full bg-foreground/12 text-foreground hover:bg-foreground/15 dark:bg-white/18 dark:text-white dark:hover:bg-white/25'
    : 'rounded-full bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary'
  const buttonSize = size === 'xs' ? 'icon-xs' : 'icon-sm'
  const iconClass = size === 'xs' ? 'size-3.5' : 'size-4'

  const toggleHeaderLyrics = () => {
    setEnabled((prev) => {
      if (prev) setFloatingHidden(false)
      return !prev
    })
  }

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size={buttonSize}
        aria-label="顶栏歌词"
        aria-pressed={enabled}
        title={enabled ? '关闭顶栏歌词' : '开启顶栏歌词'}
        onClick={toggleHeaderLyrics}
        className={cn(enabled ? activeClass : inactiveClass)}
      >
        <Captions className={iconClass} />
      </Button>

      {enabled && !headerHidden ? (
        <Button
          type="button"
          variant="ghost"
          size={buttonSize}
          aria-label="隐藏全局播放器"
          title="隐藏全局播放器"
          onClick={() => setFloatingHidden(true)}
          className={cn(inactiveClass)}
        >
          <PanelBottomClose className={iconClass} />
        </Button>
      ) : null}
    </>
  )
}
