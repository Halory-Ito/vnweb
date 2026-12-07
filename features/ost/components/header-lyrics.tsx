'use client'

import { useAtom, useAtomValue, useSetAtom } from 'jotai'
import { Music2, PanelBottomClose, PanelBottomOpen, Pause, Play } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'

import {
  floatingPlayerHiddenAtom,
  headerLyricSnapshotAtom,
  headerLyricsEnabledAtom,
  playerHeaderCommandAtom,
  type PlayerHeaderCommand,
} from '../lib/header-lyrics'
import { Button } from '@/components/ui/button'
import { ButtonGroup } from '@/components/ui/button-group'
import { cn } from '@/lib/utils'

type HeaderLyricsProps = {
  className?: string
}

export function HeaderLyrics({ className }: HeaderLyricsProps) {
  const enabled = useAtomValue(headerLyricsEnabledAtom)
  const snapshot = useAtomValue(headerLyricSnapshotAtom)
  const [floatingHidden, setFloatingHidden] = useAtom(floatingPlayerHiddenAtom)
  const setCommand = useSetAtom(playerHeaderCommandAtom)
  const reduceMotion = useReducedMotion()

  if (!enabled || !snapshot) return null

  const dispatchCommand = (type: PlayerHeaderCommand['type']) =>
    setCommand((prev) => ({ type, token: (prev?.token ?? 0) + 1 }))

  const tooltipText = snapshot.secondary
    ? `${snapshot.primary}\n${snapshot.secondary}`
    : snapshot.primary

  return (
    <div className={cn('flex min-w-0 flex-1 items-center justify-center', className)}>
      <ButtonGroup className="max-w-[min(100%,38rem)] min-w-0">
        <Button
          type="button"
          variant="outline"
          onClick={() => dispatchCommand('fullscreen')}
          title={tooltipText}
          aria-label={`展开全屏播放器：${snapshot.songName}`}
          className="h-9 min-w-0 flex-1 gap-2 px-3 sm:min-w-40"
        >
          <Music2
            aria-hidden="true"
            className={cn(
              'size-3.5 shrink-0 transition-colors',
              snapshot.isPlaying ? 'text-primary' : 'text-muted-foreground',
            )}
          />
          <div
            className={cn(
              'min-w-0 flex-1 overflow-hidden text-center transition-opacity duration-200',
              !snapshot.isPlaying && 'opacity-75',
            )}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={snapshot.cueKey}
                initial={reduceMotion ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0, y: -4 }}
                transition={{ duration: reduceMotion ? 0 : 0.16, ease: [0.22, 1, 0.36, 1] }}
                className="min-w-0"
              >
                {snapshot.secondary ? (
                  <>
                    <p className="truncate text-xs leading-tight font-medium">{snapshot.primary}</p>
                    <p className="text-muted-foreground truncate text-[11px] leading-tight">
                      {snapshot.secondary}
                    </p>
                  </>
                ) : (
                  <p className="truncate text-xs leading-tight font-medium sm:text-sm">
                    {snapshot.primary}
                  </p>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </Button>

        {floatingHidden ? (
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => dispatchCommand('toggle')}
            aria-label={snapshot.isPlaying ? '暂停播放' : '继续播放'}
            title={snapshot.isPlaying ? '暂停' : '播放'}
            className="hidden shrink-0 sm:inline-flex"
          >
            {snapshot.isPlaying ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
          </Button>
        ) : null}

        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => setFloatingHidden((prev) => !prev)}
          aria-pressed={floatingHidden}
          aria-label={floatingHidden ? '显示全局播放器' : '隐藏全局播放器'}
          title={floatingHidden ? '显示全局播放器' : '隐藏全局播放器'}
          className="shrink-0"
        >
          {floatingHidden ? (
            <PanelBottomOpen className="size-4" />
          ) : (
            <PanelBottomClose className="size-4" />
          )}
        </Button>
      </ButtonGroup>
    </div>
  )
}
