'use client'

import { getDirectPvUrl } from '../lib/pv-utils'
import { isAdaptiveUrl } from '../lib/shaka'
import { PvCover } from './pv-cover'
import { DanmakuProvider } from './pv-danmaku'
import { PvFilePlayer } from './pv-file-player'
import { PvFullscreen } from './pv-fullscreen'
import { PvStreamPlayer } from './pv-stream-player'
import { parseVideoLink } from '@/lib/video-link'

import type { PvItem } from '../types'

export function PvPlayback({
  item,
  autoPlay = false,
  onDuration,
}: {
  item: Pick<PvItem, 'url' | 'name' | 'metadata'>
  autoPlay?: boolean
  onDuration?: (duration: number) => void
}) {
  const url = getDirectPvUrl(item.url)
  const link = url ? '' : (parseVideoLink(item.url)?.url ?? '')
  const fallback = (
    <PvFilePlayer
      metadata={item.metadata}
      name={item.name}
      key={item.url}
      url={url}
      link={link}
      autoPlay={autoPlay}
      onDuration={onDuration}
    />
  )
  if (!link && !isAdaptiveUrl(url)) return <PvFullscreen key={item.url}>{fallback}</PvFullscreen>
  return (
    <DanmakuProvider key={item.url} url={link}>
      <PvFullscreen key={item.url}>
        <PvStreamPlayer
          metadata={item.metadata}
          name={item.name}
          key={item.url}
          url={link || url}
          online={!!link}
          autoPlay={autoPlay}
          onDuration={onDuration}
        >
          {fallback}
        </PvStreamPlayer>
      </PvFullscreen>
    </DanmakuProvider>
  )
}

export function PvPreviewPlayer({
  item,
  editing = false,
  onDuration,
}: {
  item: PvItem
  editing?: boolean
  onDuration: (duration: number) => void
}) {
  return (
    <div className="bg-muted relative grid aspect-video min-w-0 overflow-hidden rounded-xl border">
      {editing ? (
        <PvCover item={item} className="absolute inset-0 size-full" />
      ) : (
        <PvPlayback item={item} autoPlay onDuration={onDuration} />
      )}
    </div>
  )
}
