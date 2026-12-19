'use client'

import {
  ChevronLeftIcon,
  ChevronRightIcon,
  PencilIcon,
  Trash2Icon,
  UserRoundIcon,
} from 'lucide-react'
import { useEffect, useState } from 'react'

import { BirthdayButton } from './birthday-reminders'
import { SpoilerText } from '@/components/spoiler-blur'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  buildCharacterInfoRows,
  getCharacterDisplayName,
} from '@/features/character/lib/character-format'
import { CharacterQuotes } from '@/features/game'

import type { CharacterRecord } from '@/types/character'

type CharacterDetailDialogProps = {
  character: CharacterRecord | null
  currentIndex: number
  totalCount: number
  onClose: () => void
  onPrev: () => void
  onNext: () => void
  onEdit: (character: CharacterRecord) => void
  onDelete: (character: CharacterRecord) => void
}

function CharacterPortrait({ imageUrl, alt }: { imageUrl: string; alt: string }) {
  const [failed, setFailed] = useState(false)
  const trimmed = imageUrl.trim()

  if (!trimmed || failed) {
    return (
      <div className="bg-muted/30 text-muted-foreground flex aspect-3/4 w-full items-center justify-center rounded-xl border">
        <UserRoundIcon className="size-12 opacity-45" />
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-xl border">
      <img
        src={trimmed}
        alt={alt}
        referrerPolicy="no-referrer"
        className="h-auto w-full object-cover object-top"
        onError={() => setFailed(true)}
      />
    </div>
  )
}

export function CharacterDetailDialog({
  character,
  currentIndex,
  totalCount,
  onClose,
  onPrev,
  onNext,
  onEdit,
  onDelete,
}: CharacterDetailDialogProps) {
  useEffect(() => {
    if (!character || totalCount <= 1) return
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
  }, [character, onNext, onPrev, totalCount])

  if (!character) return null

  const displayName = getCharacterDisplayName(character)
  const hasDistinctOriginal = Boolean(character.original && character.original !== character.name)
  const infoRows = buildCharacterInfoRows(character)

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader className="pr-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <DialogTitle className="truncate text-lg">{displayName}</DialogTitle>
              <DialogDescription className={hasDistinctOriginal ? undefined : 'sr-only'}>
                {hasDistinctOriginal ? character.original : `${displayName} 角色详情`}
              </DialogDescription>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {totalCount > 1 ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    aria-label="上一个角色"
                    onClick={onPrev}
                  >
                    <ChevronLeftIcon />
                  </Button>
                  <span className="text-muted-foreground px-1 text-xs tabular-nums">
                    {currentIndex + 1}/{totalCount}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    aria-label="下一个角色"
                    onClick={onNext}
                  >
                    <ChevronRightIcon />
                  </Button>
                </>
              ) : null}

              <BirthdayButton character={character} />
              <Button type="button" variant="outline" size="sm" onClick={() => onEdit(character)}>
                <PencilIcon />
                编辑
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-destructive hover:text-destructive"
                onClick={() => onDelete(character)}
              >
                <Trash2Icon />
                删除
              </Button>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-[220px_minmax(0,1fr)]">
            <CharacterPortrait
              key={`${character.id}-${character.imageUrl}`}
              imageUrl={character.imageUrl}
              alt={displayName}
            />

            <div className="grid grid-cols-1 gap-2.5 self-start sm:grid-cols-2">
              {infoRows.map((row) => (
                <div key={row.label} className="bg-muted/30 space-y-1 rounded-lg p-2.5">
                  <div className="text-muted-foreground text-xs">{row.label}</div>
                  <div className="text-sm font-medium wrap-anywhere">{row.value}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2 border-t pt-4">
            <div className="text-sm font-semibold">角色简介</div>
            <SpoilerText
              key={character.id}
              enabled={Boolean(character.description?.trim())}
              className="text-muted-foreground text-sm leading-relaxed whitespace-pre-wrap"
            >
              {character.description || '暂无简介'}
            </SpoilerText>
          </div>

          <div className="space-y-2 border-t pt-4">
            <div className="text-sm font-semibold">角色台词</div>
            <CharacterQuotes characterId={character.vndbId} />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
