'use client'

import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ImageIcon,
  MoreHorizontalIcon,
  PencilIcon,
  RotateCcwIcon,
  RotateCwIcon,
  Trash2Icon,
  Undo2Icon,
  WallpaperIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

import type { useImageViewer } from '@/features/game/hooks/use-image-viewer'
import type { CgRecord } from '@/types/cg'

type CgViewerToolbarProps = {
  cg: CgRecord
  currentIndex: number
  totalCount: number
  isApplyingMedia: boolean
  viewer: ReturnType<typeof useImageViewer>
  onPrev: () => void
  onNext: () => void
  onSetAsBackground?: (cg: CgRecord) => void
  onSetAsCover?: (cg: CgRecord) => void
  onEdit?: (cg: CgRecord) => void
  onDelete?: (cg: CgRecord) => void
}

export function CgViewerToolbar({
  cg,
  currentIndex,
  totalCount,
  isApplyingMedia,
  viewer,
  onPrev,
  onNext,
  onSetAsBackground,
  onSetAsCover,
  onEdit,
  onDelete,
}: CgViewerToolbarProps) {
  const zoomPercent = `${Math.round(viewer.zoom * 100)}%`
  const hasActions = Boolean(onSetAsBackground || onSetAsCover || onEdit || onDelete)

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
    <div className="flex flex-wrap items-center gap-1.5">
      {totalCount > 1 ? (
        <>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label="上一张 CG"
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
            aria-label="下一张 CG"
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

      {hasActions ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="outline" size="icon-sm" aria-label="更多操作">
              <MoreHorizontalIcon className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {onSetAsBackground ? (
              <DropdownMenuItem disabled={isApplyingMedia} onSelect={() => onSetAsBackground(cg)}>
                <WallpaperIcon /> 设为游戏背景
              </DropdownMenuItem>
            ) : null}
            {onSetAsCover ? (
              <DropdownMenuItem disabled={isApplyingMedia} onSelect={() => onSetAsCover(cg)}>
                <ImageIcon /> 设为游戏封面
              </DropdownMenuItem>
            ) : null}
            {(onSetAsBackground || onSetAsCover) && (onEdit || onDelete) ? (
              <DropdownMenuSeparator />
            ) : null}
            {onEdit ? (
              <DropdownMenuItem onSelect={() => onEdit(cg)}>
                <PencilIcon /> 编辑信息
              </DropdownMenuItem>
            ) : null}
            {onDelete ? (
              <DropdownMenuItem variant="destructive" onSelect={() => onDelete(cg)}>
                <Trash2Icon /> 删除 CG
              </DropdownMenuItem>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </div>
  )
}
