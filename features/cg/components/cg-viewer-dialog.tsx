'use client'

import { useEffect, useState } from 'react'

import { CgViewerToolbar } from './cg-viewer-toolbar'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  formatCgFileSize,
  formatCgResolution,
  getCgCategoryLabel,
  getCgDisplayName,
} from '@/features/cg/lib/cg-format'
import { initialImageViewerView, useImageViewer } from '@/features/game/hooks/use-image-viewer'
import { buildGameImagePreviewUrl } from '@/lib/game-image-preview'
import { cn } from '@/lib/utils'

import type { CgRecord } from '@/types/cg'

type CgViewerDialogProps = {
  cg: CgRecord | null
  currentIndex: number
  totalCount: number
  isApplyingMedia?: boolean
  onClose: () => void
  onCloseAutoFocus?: (event: Event) => void
  onPrev: () => void
  onNext: () => void
  onSetAsBackground?: (cg: CgRecord) => void
  onSetAsCover?: (cg: CgRecord) => void
  onEdit?: (cg: CgRecord) => void
  onDelete?: (cg: CgRecord) => void
}

function CgViewerBody(props: CgViewerDialogProps & { cg: CgRecord }) {
  const {
    cg,
    currentIndex,
    totalCount,
    isApplyingMedia = false,
    onClose,
    onCloseAutoFocus,
    onPrev,
    onNext,
    ...actions
  } = props
  const [view, setView] = useState(initialImageViewerView)
  const viewer = useImageViewer({ view, setView })
  const title = getCgDisplayName(cg)
  const src = buildGameImagePreviewUrl(cg.url)
  const resolution = formatCgResolution(cg.width, cg.height)
  const fileSize = formatCgFileSize(cg.fileSize)

  useEffect(() => {
    if (totalCount <= 1) return
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      event.preventDefault()
      if (event.key === 'ArrowLeft') onPrev()
      else onNext()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onNext, onPrev, totalCount])

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        onCloseAutoFocus={onCloseAutoFocus}
        className="flex h-[88dvh] max-h-[88dvh] flex-col gap-3 overflow-hidden p-4 sm:max-w-[92vw] lg:max-w-6xl"
      >
        <DialogHeader className="shrink-0 pr-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <DialogTitle className="min-w-0 truncate">{title}</DialogTitle>
            <CgViewerToolbar
              cg={cg}
              currentIndex={currentIndex}
              totalCount={totalCount}
              isApplyingMedia={isApplyingMedia}
              viewer={viewer}
              onPrev={onPrev}
              onNext={onNext}
              {...actions}
            />
          </div>
          <DialogDescription className="sr-only">{title}</DialogDescription>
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
          {src && !viewer.loadError ? (
            <img
              src={src}
              alt={title}
              draggable={false}
              referrerPolicy="no-referrer"
              onLoad={viewer.handleLoad}
              onError={viewer.handleLoadError}
              style={{
                width: viewer.image ? viewer.image.width * viewer.scale : 0,
                height: viewer.image ? viewer.image.height * viewer.scale : 0,
                transform: `translate3d(${viewer.offset.x}px, ${viewer.offset.y}px, 0) scale(${view.zoom}) rotate(${view.rotation}deg)`,
              }}
              className="pointer-events-none absolute max-w-none"
            />
          ) : (
            <div className="text-muted-foreground text-sm">图片加载失败</div>
          )}
        </div>

        <div className="text-muted-foreground flex shrink-0 flex-wrap items-center gap-2 text-xs">
          <Badge variant="outline">{getCgCategoryLabel(cg.category)}</Badge>
          {resolution ? <span className="tabular-nums">{resolution}</span> : null}
          {fileSize ? <span className="tabular-nums">{fileSize}</span> : null}
          {cg.source ? <span>来源：{cg.source}</span> : null}
          {cg.description ? <span className="min-w-0 truncate">{cg.description}</span> : null}
        </div>
      </DialogContent>
    </Dialog>
  )
}

export function CgViewerDialog(props: CgViewerDialogProps) {
  if (!props.cg) return null
  return <CgViewerBody key={`${props.cg.id}-${props.cg.url}`} {...props} cg={props.cg} />
}
