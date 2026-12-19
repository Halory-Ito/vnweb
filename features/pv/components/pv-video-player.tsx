import { Maximize, Minimize, Pause, Play, Volume2, VolumeX } from 'lucide-react'

import { useVideoControls } from '../hooks/use-video-controls'
import { DanmakuLayer, DanmakuSettings } from './pv-danmaku'
import { Timeline, rail } from './pv-timeline'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Spinner } from '@/components/ui/spinner'
import { cn } from '@/lib/utils'

import type { ReactNode } from 'react'

const button = 'text-white hover:bg-white/15 hover:text-white dark:hover:bg-white/15'

export function PvVideoPlayer({
  setVideo,
  autoPlay,
  restore,
  onDuration,
  onError,
  children,
}: {
  setVideo: (video: HTMLVideoElement | null) => void
  autoPlay?: boolean
  restore?: (video: HTMLVideoElement) => void
  onDuration?: (duration: number) => void
  onError?: () => void
  children?: ReactNode
}) {
  const c = useVideoControls(setVideo)
  const { video, screen } = c
  const label = c.paused ? '播放' : '暂停'
  return (
    <div
      role="group"
      aria-label="视频播放器"
      tabIndex={0}
      onKeyDown={c.keyDown}
      onPointerMove={c.wake}
      onPointerDown={(e) => {
        c.wake()
        if (e.target instanceof HTMLVideoElement) e.currentTarget.focus({ preventScroll: true })
      }}
      className={cn(
        '@container relative size-full min-h-0 min-w-0 bg-black text-white',
        c.hidden && 'cursor-none',
      )}
    >
      <video
        ref={c.ref}
        {...c.events}
        autoPlay={autoPlay}
        playsInline
        preload="metadata"
        onError={onError}
        onLoadedMetadata={(e) => {
          restore?.(e.currentTarget)
          const seconds = e.currentTarget.duration
          if (Number.isFinite(seconds) && seconds > 0) onDuration?.(Math.round(seconds))
        }}
        className="absolute inset-0 size-full object-contain"
      />
      {video && <DanmakuLayer video={video} />}
      {(c.waiting || c.paused) && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 m-auto grid size-12 place-items-center rounded-full bg-black/55"
        >
          {c.waiting ? <Spinner className="size-6" /> : <Play className="fill-current" />}
        </div>
      )}
      {video && (
        <div
          className={cn(
            'absolute inset-x-0 bottom-0 flex cursor-auto flex-col gap-1 bg-linear-to-t from-black/90 via-black/55 to-transparent px-2 pt-8 pb-2 transition-opacity @md:px-4',
            c.hidden &&
              'pointer-events-none opacity-0 has-[:focus-visible]:pointer-events-auto has-[:focus-visible]:opacity-100 has-[[data-state=open]]:opacity-100 has-[[data-state=open]]:pointer-events-auto has-[:active]:opacity-100 has-[:active]:pointer-events-auto',
          )}
        >
          <Timeline video={video} />
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className={button}
              aria-label={label}
              title={label}
              onClick={c.play}
            >
              {c.paused ? <Play /> : <Pause />}
            </Button>
            <div className="group/volume flex items-center">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className={button}
                aria-label={c.volume ? '静音' : '取消静音'}
                onClick={c.mute}
              >
                {c.volume ? <Volume2 /> : <VolumeX />}
              </Button>
              <div className="hidden w-0 overflow-hidden opacity-0 transition-[width,opacity] duration-150 group-hover/volume:w-24 group-hover/volume:opacity-100 group-has-[:focus-visible]/volume:w-24 group-has-[:focus-visible]/volume:opacity-100 has-[:active]:w-24 has-[:active]:opacity-100 motion-reduce:transition-none @sm:block">
                <Slider
                  className={cn(rail, 'mx-2 h-8 w-20')}
                  thumbLabel="音量"
                  max={1}
                  step={0.01}
                  value={[c.volume]}
                  onValueChange={([v]) => c.adjust(v)}
                />
              </div>
            </div>
            <div className="flex-1" />
            <DanmakuSettings />
            <Select
              value={String(c.rate)}
              onValueChange={(v) => {
                video.playbackRate = Number(v)
              }}
            >
              <SelectTrigger
                size="sm"
                aria-label="播放速度"
                className="border-0 bg-transparent px-2 text-white dark:bg-transparent [&_svg]:hidden"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent side="top" container={screen.container}>
                <SelectGroup>
                  {[0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((rate) => (
                    <SelectItem key={rate} value={String(rate)}>
                      {rate}×
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
            {children}
            {screen.supported && (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className={button}
                aria-label={screen.container ? '退出全屏' : '全屏'}
                onClick={screen.toggle}
              >
                {screen.container ? <Minimize /> : <Maximize />}
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
