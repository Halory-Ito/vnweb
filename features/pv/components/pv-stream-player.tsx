import { usePlayerScreen } from '../hooks/use-pv-fullscreen'
import { usePvStream } from '../hooks/use-pv-stream'
import { PvDownload } from './pv-download'
import { PvVideoPlayer } from './pv-video-player'
import {
  Select,
  SelectGroup,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'

import type { ReactNode } from 'react'

export function PvStreamPlayer({
  metadata,
  name,
  url,
  online,
  autoPlay,
  onDuration,
  children,
}: {
  url: string
  name: string
  metadata?: import('../types').PvItem['metadata']
  online: boolean
  autoPlay: boolean
  onDuration?: (seconds: number) => void
  children: ReactNode
}) {
  const stream = usePvStream(url, online, autoPlay)
  const screen = usePlayerScreen()
  if (stream.failed)
    return online ? (
      <>{children}</>
    ) : (
      <p role="alert" className="m-auto text-sm">
        流媒体播放失败，请打开原始链接。
      </p>
    )
  if (!stream.manifest) return <Spinner className="m-auto size-6" aria-label="正在解析视频" />
  return (
    <PvVideoPlayer setVideo={stream.setVideo} onDuration={onDuration}>
      {online && (
        <PvDownload
          name={name}
          metadata={metadata}
          link={url}
          levels={stream.levels}
          height={Number(stream.quality) || 0}
        />
      )}
      {stream.levels.length > 0 && (
        <Select value={stream.quality} onValueChange={stream.select}>
          <SelectTrigger
            size="sm"
            aria-label="清晰度"
            className="border-0 bg-black/50 px-2 text-white dark:bg-black/50 [&_svg]:hidden"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent side="top" container={screen.container}>
            <SelectGroup>
              <SelectItem value="auto">自动</SelectItem>
              {stream.levels.map((level) => (
                <SelectItem key={level} value={String(level)}>
                  {level}p
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      )}
    </PvVideoPlayer>
  )
}
