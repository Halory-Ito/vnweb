'use client'

import { CheckIcon, PencilIcon, Trash2Icon, UserRoundIcon } from 'lucide-react'
import { useState, type MouseEvent } from 'react'

import { Button } from '@/components/ui/button'
import { getCharacterDisplayName } from '@/features/character/lib/character-format'
import { cn } from '@/lib/utils'

import type { CharacterRecord } from '@/types/character'

type CharacterManageCardProps = {
  character: CharacterRecord
  isEditMode: boolean
  selectionMode: boolean
  isSelected: boolean
  onView: (character: CharacterRecord) => void
  onEdit: (character: CharacterRecord) => void
  onDelete: (character: CharacterRecord) => void
  onToggleSelect: (id: number) => void
}

export function CharacterManageCard({
  character,
  isEditMode,
  selectionMode,
  isSelected,
  onView,
  onEdit,
  onDelete,
  onToggleSelect,
}: CharacterManageCardProps) {
  const [imageFailed, setImageFailed] = useState(false)
  const displayName = getCharacterDisplayName(character)
  const hasImage = Boolean(character.imageUrl.trim()) && !imageFailed
  const showSelectionControl = isEditMode || selectionMode

  const handleCardClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (selectionMode || (isEditMode && (event.ctrlKey || event.metaKey))) {
      onToggleSelect(character.id)
      return
    }
    onView(character)
  }

  return (
    <div
      className={cn(
        'group bg-muted/25 relative aspect-3/4 w-full overflow-hidden rounded-xl border transition-all duration-200',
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
            src={character.imageUrl}
            alt={displayName}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="h-full w-full origin-top object-cover object-top motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out motion-safe:group-hover:scale-105"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className="text-muted-foreground flex h-full items-center justify-center">
            <UserRoundIcon className="size-10 opacity-45" />
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-linear-to-t from-black/75 via-black/35 to-transparent p-2.5">
          <div className="truncate text-sm font-medium text-white">{displayName}</div>
          {character.original && character.original !== character.name ? (
            <div className="truncate text-xs text-white/80">{character.original}</div>
          ) : null}
        </div>
      </button>

      {showSelectionControl ? (
        <button
          type="button"
          aria-label={isSelected ? `取消选择 ${displayName}` : `选择 ${displayName}`}
          aria-pressed={isSelected}
          onClick={() => onToggleSelect(character.id)}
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
            onClick={() => onEdit(character)}
          >
            <PencilIcon className="size-3.5" />
          </Button>
          <Button
            type="button"
            size="icon-xs"
            variant="ghost"
            className="text-destructive hover:text-destructive rounded-full"
            aria-label={`删除 ${displayName}`}
            onClick={() => onDelete(character)}
          >
            <Trash2Icon className="size-3.5" />
          </Button>
        </div>
      ) : null}
    </div>
  )
}
