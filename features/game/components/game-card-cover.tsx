'use client'

import { ImageOffIcon, PlayIcon } from 'lucide-react'
import { motion } from 'motion/react'
import Image from 'next/image'
import { memo, useState } from 'react'
import { toast } from 'sonner'

import { GAME_COVER_SPRING_TRANSITION } from '../lib/game-cover-transition'
import GameCardPlayInfo from './game-card-play-info'
import { Button } from '@/components/ui/button'

type GameCardCoverProps = {
  cover: string
  title: string
  radius: number
  coverPriority?: 'high' | 'eager'
  hasHref: boolean
  selectionMode: boolean
  interacted: boolean
  isLaunching: boolean
  showPlayInfo: boolean
  playTime: number
  lastRunAt: string
  mountMotion: boolean
  sharedLayoutId?: string
  onLaunch: (event: React.MouseEvent<HTMLButtonElement>) => void
}

const COVER_FRAME_CLASS =
  'relative aspect-3/4 w-full overflow-hidden shadow-lg transition-shadow duration-300 md:group-hover:shadow-2xl'

export default memo(function GameCardCover({
  cover,
  title,
  radius,
  coverPriority,
  hasHref,
  selectionMode,
  interacted,
  isLaunching,
  showPlayInfo,
  playTime,
  lastRunAt,
  mountMotion,
  sharedLayoutId,
  onLaunch,
}: GameCardCoverProps) {
  const [failedCover, setFailedCover] = useState<string>()
  const content = (
    <>
      {!cover || failedCover === cover ? (
        <div className="bg-muted flex h-full w-full flex-col items-center justify-center gap-2">
          <ImageOffIcon className="text-muted-foreground size-8" />
          <span className="text-muted-foreground text-xs">
            {cover ? '封面加载失败' : '暂无封面'}
          </span>
        </div>
      ) : (
        <Image
          className="h-full w-full cursor-pointer object-cover"
          src={cover}
          alt={title}
          fill
          sizes="(max-width: 640px) 45vw, 176px"
          loading={coverPriority ? 'eager' : 'lazy'}
          fetchPriority={coverPriority === 'high' ? 'high' : undefined}
          onError={() => {
            setFailedCover(cover)
            toast.error(`"${title}" 封面加载失败`, {
              description: '外部图片链接可能已失效或网络不稳定',
            })
          }}
        />
      )}

      {!selectionMode && interacted && (
        <div className="absolute inset-0 hidden flex-col items-center justify-center bg-linear-to-t from-black/90 via-black/50 to-transparent opacity-0 transition-opacity duration-300 md:flex md:group-hover:opacity-100">
          {!hasHref && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="mb-5 size-14 rounded-full bg-white/20 shadow-lg transition-all duration-300 hover:scale-105 hover:bg-white/60 hover:shadow-xl dark:bg-black/20 dark:hover:bg-black/60"
              onClick={onLaunch}
              disabled={isLaunching}
            >
              <PlayIcon size={24} />
            </Button>
          )}
        </div>
      )}
      {showPlayInfo && (
        <GameCardPlayInfo playTime={playTime} lastRunAt={lastRunAt} selectionMode={selectionMode} />
      )}
    </>
  )

  return (
    <div className="relative w-full">
      {mountMotion ? (
        <motion.div
          layoutId={sharedLayoutId}
          transition={GAME_COVER_SPRING_TRANSITION}
          className={COVER_FRAME_CLASS}
          style={{ borderRadius: radius }}
        >
          {content}
        </motion.div>
      ) : (
        <div className={COVER_FRAME_CLASS} style={{ borderRadius: radius }}>
          {content}
        </div>
      )}
    </div>
  )
})
