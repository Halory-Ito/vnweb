'use client'

import dayjs from 'dayjs'
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  RotateCcwIcon,
  RotateCwIcon,
  Undo2Icon,
  ZoomInIcon,
  ZoomOutIcon,
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { formatCgFileSize } from '@/features/cg'
import { useImageViewer, useKeyedImageViewerView } from '@/hooks/use-image-viewer'
import { cn } from '@/lib/utils'

import type { GameScreenshotItem } from '@/types/game-screenshot'

type GameScreenshotViewerDialogProps = {
  item: GameScreenshotItem | null
  currentIndex: number
  totalCount: number
  onClose: () => void
  onCloseAutoFocus?: () => void
  onPrev: () => void
  onNext: () => void
}

function ScreenshotViewerBody({
  item,
  currentIndex,
  totalCount,
  onClose,
  onCloseAutoFocus,
  onPrev,
  onNext,
}: Omit<GameScreenshotViewerDialogProps, 'item'> & { item: GameScreenshotItem }) {
  const viewState = useKeyedImageViewerView(item.id)
  const viewer = useImageViewer(viewState)
  const zoomPercent = `${Math.round(viewer.zoom * 100)}%`
  const fileSize = formatCgFileSize(item.size)
  const modifiedText = item.modifiedAt ? dayjs(item.modifiedAt).format('YYYY-MM-DD HH:mm') : ''

  const toolButtons = [
    { icon: ZoomOutIcon, label: '缩小图片', disabled: !viewer.canZoomOut, onClick: viewer.zoomOut },
    { icon: ZoomInIcon, label: '放大图片', disabled: !viewer.canZoomIn, onClick: viewer.zoomIn },
    {
      icon: RotateCcwIcon,
      label: '逆时针旋转 90 度',
      disabled: !viewer.ready,
      onClick: viewer.rotateLeft,
    },
    {
      icon: RotateCwIcon,
      label: '顺时针旋转 90 度',
      disabled: !viewer.ready,
      onClick: viewer.rotateRight,
    },
    { icon: Undo2Icon, label: '重置视图', disabled: !viewer.ready, onClick: viewer.reset },
  ]

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        onCloseAutoFocus={(event) => {
          if (!onCloseAutoFocus) return
          event.preventDefault()
          onCloseAutoFocus()
        }}
        className="flex h-[88dvh] max-h-[88dvh] flex-col gap-3 overflow-hidden p-4 sm:max-w-[92vw] lg:max-w-6xl"
      >
        <DialogHeader className="shrink-0 pr-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <DialogTitle className="min-w-0 truncate">{item.name}</DialogTitle>
            <div className="flex flex-wrap items-center gap-1.5">
              {totalCount > 1 ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    aria-label="上一张截图"
                    onClick={onPrev}
                  >
                    <ChevronLeftIcon className="size-4" />
                  </Button>
                  <span className="text-muted-foreground px-1 text-xs tabular-nums">
                    {currentIndex + 1}/{totalCount}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    aria-label="下一张截图"
                    onClick={onNext}
                  >
                    <ChevronRightIcon className="size-4" />
                  </Button>
                </>
              ) : null}

              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-w-14 tabular-nums"
                aria-label={`适应窗口，当前缩放 ${zoomPercent}`}
                disabled={!viewer.ready}
                onClick={viewer.fitToViewport}
              >
                {zoomPercent}
              </Button>

              {toolButtons.map(({ icon: Icon, label, disabled, onClick }) => (
                <Button
                  key={label}
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  aria-label={label}
                  disabled={disabled}
                  onClick={onClick}
                >
                  <Icon className="size-4" />
                </Button>
              ))}
            </div>
          </div>
          <DialogDescription className="sr-only">{item.relativePath}</DialogDescription>
        </DialogHeader>

        <div
          ref={viewer.viewportRef}
          className={cn(
            'bg-muted/20 relative grid min-h-0 flex-1 place-items-center overflow-hidden rounded-md border select-none',
            viewer.ready && 'touch-pinch-zoom',
            viewer.canPan && (viewer.isDragging ? 'cursor-grabbing' : 'cursor-grab'),
          )}
          onDoubleClick={viewer.handleDoubleClick}
          onPointerDown={viewer.handlePointerDown}
          onPointerMove={viewer.handlePointerMove}
          onPointerUp={viewer.handlePointerEnd}
          onPointerCancel={viewer.handlePointerEnd}
          onLostPointerCapture={viewer.handlePointerEnd}
        >
          {item.url && !viewer.loadError ? (
            <img
              src={item.url}
              alt={item.name}
              draggable={false}
              onLoad={viewer.handleLoad}
              onError={viewer.handleLoadError}
              style={
                viewer.image
                  ? {
                      width: viewer.image.width * viewer.scale,
                      height: viewer.image.height * viewer.scale,
                      transform: `translate3d(${viewer.offset.x}px, ${viewer.offset.y}px, 0) scale(${viewer.zoom}) rotate(${viewer.rotation}deg)`,
                    }
                  : undefined
              }
              className={cn(
                'pointer-events-none',
                viewer.image ? 'absolute max-w-none' : 'max-h-full max-w-full object-contain',
              )}
            />
          ) : (
            <div className="text-muted-foreground text-sm">图片加载失败</div>
          )}
        </div>

        <div className="text-muted-foreground flex shrink-0 flex-wrap items-center gap-2 text-xs">
          {item.folder ? <Badge variant="outline">{item.folder}</Badge> : null}
          {fileSize ? <span className="tabular-nums">{fileSize}</span> : null}
          {modifiedText ? <span className="tabular-nums">{modifiedText}</span> : null}
        </div>
      </DialogContent>
    </Dialog>
  )
}

export function GameScreenshotViewerDialog(props: GameScreenshotViewerDialogProps) {
  if (!props.item) return null
  return <ScreenshotViewerBody {...props} item={props.item} />
}
