'use client'

import { Volume2, VolumeX, MousePointer2, Scan, Minimize } from 'lucide-react'

import { CaptureLiveKeys } from './capture-live-keys'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export function CaptureLiveToolbar({
  token,
  sound,
  mouse,
  onMouse,
  fullscreen,
  onToggleFullscreen,
}: {
  token: string
  sound: { available: boolean; playing: boolean; toggle: () => void }
  mouse: boolean
  onMouse: () => void
  fullscreen: boolean
  onToggleFullscreen: () => void
}) {
  const soundLabel = sound.playing ? '静音' : '播放共享声音'
  const mouseLabel = mouse ? '退出鼠标控制' : '开启鼠标控制'
  const screenLabel = fullscreen ? '退出全屏' : '全屏并适应屏幕'
  return (
    <div
      className={cn(
        'flex min-w-0 max-w-[calc(100%-1.5rem)] items-center gap-2 self-center',
        fullscreen &&
          'absolute top-[max(0.75rem,env(safe-area-inset-top))] right-[max(0.75rem,env(safe-area-inset-right))] z-10 opacity-70 hover:opacity-100 focus-within:opacity-100',
      )}
    >
      <CaptureLiveKeys token={token} />
      {sound.available && (
        <Button
          type="button"
          size="icon"
          className="size-9"
          variant={sound.playing ? 'default' : 'outline'}
          aria-pressed={sound.playing}
          aria-label={soundLabel}
          title={soundLabel}
          onClick={sound.toggle}
        >
          {sound.playing ? <Volume2 /> : <VolumeX />}
        </Button>
      )}
      <Button
        type="button"
        className="size-9"
        size="icon"
        variant={mouse ? 'default' : 'outline'}
        aria-pressed={mouse}
        aria-label={mouseLabel}
        title={mouseLabel}
        onClick={onMouse}
      >
        <MousePointer2 />
      </Button>
      <Button
        type="button"
        className="size-9"
        size="icon"
        variant="outline"
        aria-pressed={fullscreen}
        aria-label={screenLabel}
        title={screenLabel}
        onClick={onToggleFullscreen}
      >
        {fullscreen ? <Minimize /> : <Scan />}
      </Button>
    </div>
  )
}
