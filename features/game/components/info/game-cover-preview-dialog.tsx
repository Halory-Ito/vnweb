'use client'

import 'atropos/css'
import Atropos from 'atropos/react'

import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

const PREVIEW_BOX_FACES = [
  'inset-y-0 right-full w-4 origin-right -rotate-y-90 bg-muted-foreground',
  'inset-y-0 left-full w-4 origin-left rotate-y-90 bg-foreground/60',
  'inset-x-0 bottom-full h-4 origin-bottom rotate-x-90 bg-muted-foreground',
  'inset-x-0 top-full h-4 origin-top -rotate-x-90 bg-foreground/70',
]

type GameCoverPreviewDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  artwork: string
  foreground: string
  title: string
  isParallax: boolean
  isLandscape: boolean
  hasHoverEffect: boolean
  naturalSize: { width: number; height: number } | null
  onImageError: (src: string) => void
}

export function GameCoverPreviewDialog({
  open,
  onOpenChange,
  artwork,
  foreground,
  title,
  isParallax,
  isLandscape,
  hasHoverEffect,
  naturalSize,
  onImageError,
}: GameCoverPreviewDialogProps) {
  const ratio = naturalSize ? naturalSize.width / naturalSize.height : null
  const maxWidth = naturalSize
    ? Math.min(Math.max(naturalSize.width, isLandscape ? 760 : 440), isLandscape ? 1200 : 680)
    : isLandscape
      ? 960
      : 520

  const stageStyle = ratio
    ? {
        aspectRatio: `${naturalSize!.width} / ${naturalSize!.height}`,
        width: `min(88vw, calc(80dvh * ${ratio}), ${maxWidth}px)`,
      }
    : undefined

  const surface = cn(
    'bg-background relative block overflow-hidden border select-none',
    isParallax ? (isLandscape ? 'rounded-2xl' : 'rounded-xl') : 'rounded-sm',
    stageStyle && 'size-full',
  )

  const artworkLayers = (
    <>
      <img
        key={artwork}
        src={artwork}
        alt={title ? `${title}封面大图` : '游戏封面大图'}
        draggable={false}
        onError={() => onImageError(artwork)}
        data-atropos-offset={isParallax ? -5 : undefined}
        className={cn(
          'pointer-events-none block object-cover select-none',
          stageStyle ? 'size-full' : 'h-auto max-h-[80dvh] w-auto max-w-[88vw]',
          isParallax && hasHoverEffect && 'scale-112',
        )}
      />
      {foreground && (
        <img
          src={foreground}
          alt=""
          draggable={false}
          onError={() => onImageError(foreground)}
          data-atropos-offset={2.5}
          className={cn(
            'pointer-events-none absolute object-contain drop-shadow-lg select-none',
            isLandscape
              ? 'inset-y-0 left-[9%] my-auto h-[48%] w-[42%] object-left'
              : 'inset-x-0 bottom-[9%] mx-auto h-[24%] w-[80%] object-bottom',
          )}
        />
      )}
    </>
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="w-fit max-w-[94vw] overflow-visible border-none bg-transparent p-0 shadow-none select-none sm:max-w-[94vw]"
      >
        <DialogTitle className="sr-only">{title ? `${title}封面大图` : '游戏封面大图'}</DialogTitle>
        <DialogDescription className="sr-only">游戏封面大图预览</DialogDescription>

        <div
          style={stageStyle}
          onMouseDown={(event) => {
            if (event.detail > 1) {
              event.preventDefault()
            }
          }}
          className={cn('select-none', !stageStyle && 'w-fit')}
        >
          {hasHoverEffect ? (
            <Atropos
              key={isParallax ? 'preview-parallax' : 'preview-box'}
              className={cn('block select-none', stageStyle && 'size-full')}
              activeOffset={isParallax ? 24 : 30}
              rotateXMax={isParallax ? 10 : 14}
              rotateYMax={isParallax ? 12 : 16}
              rotateTouch={false}
              shadowOffset={40}
              innerClassName={surface}
              rotateChildren={
                !isParallax &&
                PREVIEW_BOX_FACES.map((face) => (
                  <span
                    key={face}
                    aria-hidden="true"
                    className={cn('pointer-events-none absolute backface-hidden', face)}
                  />
                ))
              }
            >
              {artworkLayers}
            </Atropos>
          ) : (
            <div className={surface}>{artworkLayers}</div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
