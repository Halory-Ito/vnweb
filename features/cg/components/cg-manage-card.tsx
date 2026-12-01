'use client'

import { CheckIcon, ImageIcon, PencilIcon, Trash2Icon } from 'lucide-react'
import { useState, type MouseEvent } from 'react'

import { Button } from '@/components/ui/button'
import {
  formatCgResolution,
  getCgCategoryLabel,
  getCgDisplayName,
} from '@/features/cg/lib/cg-format'
import { buildGameImagePreviewUrl } from '@/lib/game-image-preview'
import { cn } from '@/lib/utils'

import type { CgRecord } from '@/types/cg'

type CgManageCardProps = {
  cg: CgRecord
  isEditMode: boolean
  selectionMode: boolean
  isSelected: boolean
  onView: (cg: CgRecord) => void
  onEdit: (cg: CgRecord) => void
  onDelete: (cg: CgRecord) => void
  onToggleSelect: (id: number) => void
}

export function CgManageCard({
  cg,
  isEditMode,
  selectionMode,
  isSelected,
  onView,
  onEdit,
  onDelete,
  onToggleSelect,
}: CgManageCardProps) {
  const [imageFailed, setImageFailed] = useState(false)
  const displayName = getCgDisplayName(cg)
  const rawSrc = (cg.thumbnail || cg.url).trim()
  const previewSrc = buildGameImagePreviewUrl(rawSrc)
  const hasImage = Boolean(previewSrc) && !imageFailed
  const resolution = formatCgResolution(cg.width, cg.height)
  const categoryLabel = cg.category.trim() ? getCgCategoryLabel(cg.category) : ''
  const metaText = [resolution, categoryLabel].filter(Boolean).join(' · ')
  const showSelectionControl = isEditMode || selectionMode

  const handleCardClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (selectionMode || (isEditMode && (event.ctrlKey || event.metaKey))) {
      onToggleSelect(cg.id)
      return
    }
    onView(cg)
  }

  return (
    <div
      className={cn(
        'group bg-muted/25 relative aspect-video w-full overflow-hidden rounded-xl border transition-all duration-200',
        isSelected
          ? 'border-primary ring-primary/40 ring-2'
          : 'hover:border-primary/60 hover:shadow-md',
      )}
    >
      <button
        type="button"
        onClick={handleCardClick}
        aria-label={displayName}
        className="focus-visible:ring-ring block h-full w-full cursor-pointer text-left outline-none focus-visible:ring-2"
      >
        {hasImage ? (
          <img
            src={previewSrc}
            alt={displayName}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out motion-safe:group-hover:scale-105"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className="text-muted-foreground flex h-full items-center justify-center">
            <ImageIcon className="size-9 opacity-45" />
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-linear-to-t from-black/80 via-black/40 to-transparent px-2.5 pt-5 pb-2">
          <span className="min-w-0 flex-1 truncate text-sm font-medium text-white">
            {displayName}
          </span>
          {metaText ? (
            <span className="shrink-0 text-[11px] text-white/80 tabular-nums">{metaText}</span>
          ) : null}
        </div>
      </button>

      {showSelectionControl ? (
        <button
          type="button"
          aria-label={isSelected ? `取消选择 ${displayName}` : `选择 ${displayName}`}
          aria-pressed={isSelected}
          onClick={() => onToggleSelect(cg.id)}
          className={cn(
            'absolute top-2.5 left-2.5 flex size-6 items-center justify-center rounded-full border shadow-xs transition-opacity duration-200',
            isSelected
              ? 'border-primary bg-primary text-primary-foreground opacity-100'
              : 'bg-background/90 text-transparent opacity-0 backdrop-blur-xs md:group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100',
            selectionMode && !isSelected && 'text-muted-foreground opacity-100',
          )}
        >
          <CheckIcon className="size-3.5" />
        </button>
      ) : null}

      {isEditMode && !selectionMode ? (
        <div className="bg-background/95 absolute top-2.5 right-2.5 flex items-center gap-0.5 rounded-full border px-1 py-0.5 opacity-0 shadow-xs backdrop-blur-xs transition-opacity duration-200 group-hover:opacity-100 focus-within:opacity-100 pointer-coarse:opacity-100">
          <Button
            type="button"
            size="icon-xs"
            variant="ghost"
            className="rounded-full"
            aria-label={`编辑 ${displayName}`}
            onClick={() => onEdit(cg)}
          >
            <PencilIcon className="size-3.5" />
          </Button>
          <Button
            type="button"
            size="icon-xs"
            variant="ghost"
            className="text-destructive hover:text-destructive rounded-full"
            aria-label={`删除 ${displayName}`}
            onClick={() => onDelete(cg)}
          >
            <Trash2Icon className="size-3.5" />
          </Button>
        </div>
      ) : null}
    </div>
  )
}
