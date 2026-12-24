'use client'
import { Gamepad2, Play, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import GameExePathDialog from '@/features/game/components/game-exe-path-dialog'

import type { useCaptureShortcuts } from '../hooks/use-capture-shortcuts'

export function CaptureShortcuts({
  waiting,
  screen,
  onManual,
  shortcuts,
}: {
  waiting: boolean
  screen: boolean
  onManual: () => void
  shortcuts: ReturnType<typeof useCaptureShortcuts>
}) {
  if (waiting)
    return (
      <div className="flex flex-col items-center gap-3">
        <div role="status" className="flex items-center gap-2 text-sm">
          <Spinner />
          {screen ? '请在选屏窗口中选择显示器' : '正在等待游戏窗口画面'}
        </div>
        <Button type="button" variant="outline" className="h-9" onClick={onManual}>
          {screen ? '使用系统选屏器' : '手动选择已打开的窗口'}
        </Button>
      </div>
    )
  return (
    <div className="relative size-full overflow-y-auto p-3 sm:p-4">
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,6rem),1fr))] gap-3 sm:grid-cols-[repeat(auto-fill,minmax(min(100%,7.5rem),1fr))] sm:gap-4">
        {!shortcuts.shortcuts.length && (
          <Gamepad2 className="text-muted-foreground absolute inset-0 m-auto size-8" />
        )}
        {shortcuts.shortcuts.map((game) => (
          <div key={game.id} className="group relative aspect-square w-full min-w-0">
            <Button
              variant="outline"
              onContextMenu={(event) => {
                event.preventDefault()
                event.currentTarget.parentElement
                  ?.querySelector<HTMLButtonElement>('[data-remove]')
                  ?.focus()
              }}
              title={'启动并捕获 ' + game.title}
              disabled={shortcuts.busy}
              className="relative size-full overflow-hidden p-0 has-[>svg]:px-0"
              style={{ borderRadius: 'var(--game-card-radius, 10px)' }}
              onClick={() => shortcuts.start(game.id)}
            >
              {game.cover ? (
                <img
                  src={game.cover}
                  alt=""
                  draggable={false}
                  loading="lazy"
                  className="absolute inset-0 size-full object-cover"
                />
              ) : (
                <Gamepad2 className="text-muted-foreground size-8" />
              )}
              <span className="absolute inset-x-0 bottom-0 truncate bg-linear-to-t from-black/90 to-transparent px-2 pt-6 pb-2 text-sm text-white">
                {game.title || game.originalTitle}
              </span>
              {shortcuts.launching && shortcuts.current === game.id ? (
                <Spinner className="relative size-6 rounded-full bg-black/60 p-1 text-white" />
              ) : (
                <Play className="relative size-8 rounded-full bg-black/60 p-2 text-white opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100" />
              )}
            </Button>
            <Button
              size="icon"
              variant="ghost"
              disabled={shortcuts.busy}
              data-remove=""
              className="pointer-events-none absolute top-1 right-1 size-7 rounded-full bg-black/60 text-white opacity-0 transition-opacity group-focus-within:pointer-events-auto group-focus-within:opacity-100 group-hover:pointer-events-auto group-hover:opacity-100 hover:bg-black/80 hover:text-white"
              aria-label={'移除快捷方式 ' + game.title}
              onClick={() => shortcuts.remove(game.id)}
            >
              <X />
            </Button>
          </div>
        ))}
      </div>
      <GameExePathDialog {...shortcuts.dialog} />
    </div>
  )
}
