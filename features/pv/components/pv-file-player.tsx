import { useRef, type ReactNode } from 'react'

import { useOnlinePv } from '../hooks/use-online-pv'
import { usePlayerScreen } from '../hooks/use-pv-fullscreen'
import { usePvVideo } from '../hooks/use-pv-playback'
import { PvDownload } from './pv-download'
import { PvVideoPlayer } from './pv-video-player'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectGroup,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from '@/components/ui/select'

function PvVideo({
  children,
  onPlaybackError,
  restore,
  url,
  autoPlay,
  onDuration,
}: {
  children: ReactNode
  url: string
  restore?: (video: HTMLVideoElement) => void
  onPlaybackError: () => void
  autoPlay: boolean
  onDuration?: (duration: number) => void
}) {
  const { setVideo, hasError, onError } = usePvVideo(url)
  return hasError ? (
    <div className="m-auto flex items-center gap-2 text-sm">
      播放失败，请打开原始链接。{children}
    </div>
  ) : (
    <PvVideoPlayer
      setVideo={setVideo}
      restore={restore}
      autoPlay={autoPlay}
      onDuration={onDuration}
      onError={() => {
        onPlaybackError()
        onError()
      }}
    >
      {children}
    </PvVideoPlayer>
  )
}

export function PvFilePlayer({
  metadata,
  name,
  link,
  url,
  autoPlay,
  onDuration,
}: {
  name: string
  metadata?: import('../types').PvItem['metadata']
  link: string
  url: string
  autoPlay: boolean
  onDuration?: (duration: number) => void
}) {
  const online = useOnlinePv(link)
  const screen = usePlayerScreen()
  const container = useRef<HTMLDivElement>(null)
  const source = url || online.source
  const levels = online.qualities.data?.heights ?? []
  const quality = link ? (
    <Select
      value={String(online.height)}
      onOpenChange={online.retryQualities}
      onValueChange={(v) =>
        online.changeHeight(Number(v), container.current?.querySelector('video') ?? null)
      }
    >
      <SelectTrigger
        size="sm"
        aria-label="清晰度"
        className="border-0 bg-black/50 px-2 text-white dark:bg-black/50 [&_svg]:hidden"
      >
        <SelectValue placeholder="清晰度">
          {online.height ? online.height + 'p' : '自动'}
        </SelectValue>
      </SelectTrigger>
      <SelectContent side="top" container={screen.container}>
        <SelectGroup>
          <SelectItem value="0">自动</SelectItem>
          {levels.map((height) => (
            <SelectItem key={height} value={String(height)}>
              {height}p
            </SelectItem>
          ))}
          {!levels.length && (
            <SelectItem disabled value="empty">
              {online.qualities.isError
                ? '读取失败，请重新打开'
                : online.qualities.isFetching
                  ? '正在读取…'
                  : '暂无其他清晰度'}
            </SelectItem>
          )}
        </SelectGroup>
      </SelectContent>
    </Select>
  ) : null
  return (
    <div ref={container} className="relative grid size-full min-h-0 min-w-0">
      {!source ? (
        <div className="m-auto p-4 text-center text-sm" role="status">
          {online.error ||
            (online.loading ? (
              <>
                <span aria-hidden="true" className="inline-block text-xl motion-safe:animate-pulse">
                  (｡•ᴗ•｡)っ …
                </span>
                <span className="mt-2 block">正在加载视频…</span>
              </>
            ) : (
              '此链接无法播放，请打开原始链接。'
            ))}
          {online.error && (
            <Button type="button" variant="outline" className="ml-2" onClick={online.retry}>
              重试
            </Button>
          )}
          {online.error && online.height > 0 && (
            <Button
              type="button"
              variant="outline"
              className="ml-2"
              onClick={() => online.changeHeight(0, null)}
            >
              恢复自动
            </Button>
          )}
        </div>
      ) : (
        <PvVideo
          key={source}
          url={source}
          restore={online.restore}
          onPlaybackError={online.onPlaybackError}
          autoPlay={online.paused === undefined ? autoPlay : !online.paused}
          onDuration={onDuration}
        >
          <PvDownload
            name={name}
            metadata={metadata}
            link={link}
            source={source}
            levels={levels}
            height={online.height}
          />
          {quality}
        </PvVideo>
      )}
    </div>
  )
}
