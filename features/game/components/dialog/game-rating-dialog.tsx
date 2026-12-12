'use client'

import { CheckIcon, StarIcon } from 'lucide-react'
import { useState } from 'react'

import { GameRatingPlatformButton } from './game-rating-platform-button'
import { GameStatusEntryDialog } from './game-status-entry-dialog'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { LoadingRows } from '@/components/ui/loading'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { useStatusPushColors } from '@/features/appearance'
import {
  useGameRatingSync,
  useGameRatingSyncAvailability,
} from '@/features/game/hooks/use-game-rating-sync'
import { useEnabledPlatforms } from '@/hooks/use-enabled-platforms'
import { DEFAULT_GAME_STATUS_PUSH_COLORS } from '@/lib/settings/game-status-sync'
import { cn } from '@/lib/utils'

import type { GameRatingSyncProvider } from '@/types'

type GameRatingDialogProps = {
  gameId: number
  gameName: string
  currentRating: number
  open: boolean
  onOpenChange: (open: boolean) => void
  onRatingChange: (rating: number) => void
  disabled?: boolean
}

const SCORE_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const

export default function GameRatingDialog({
  gameId,
  gameName,
  currentRating,
  open,
  onOpenChange,
  onRatingChange,
  disabled,
}: GameRatingDialogProps) {
  const { isPlatformEnabled } = useEnabledPlatforms()
  const { data: pushColors = DEFAULT_GAME_STATUS_PUSH_COLORS } = useStatusPushColors()
  const availability = useGameRatingSyncAvailability(gameId)
  const visiblePlatforms = (availability.data ?? []).filter((platform) =>
    isPlatformEnabled(platform.provider, 'rating-sync'),
  )
  const [bindingProvider, setBindingProvider] = useState<GameRatingSyncProvider>()
  const sync = useGameRatingSync(gameId)
  const busy = disabled || sync.isPending
  const selectedRating =
    Number.isInteger(currentRating) && currentRating >= 1 && currentRating <= 10 ? currentRating : 0

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(nextOpen) => {
          if (!busy) onOpenChange(nextOpen)
        }}
      >
        <DialogContent aria-describedby={undefined} className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <StarIcon className="size-5" />
              我的评分
            </DialogTitle>
          </DialogHeader>

          <div className="py-4">
            <RadioGroup
              value={String(selectedRating)}
              onValueChange={(value) => {
                const nextRating = Number(value)
                if (!busy && nextRating !== selectedRating) onRatingChange(nextRating)
              }}
              className="space-y-3"
            >
              <div className="grid grid-cols-5 gap-2.5">
                {SCORE_OPTIONS.map((score) => (
                  <div key={score} className="relative">
                    <RadioGroupItem
                      value={String(score)}
                      id={`rating-${score}`}
                      className="peer sr-only"
                      disabled={busy}
                    />
                    <Label
                      htmlFor={`rating-${score}`}
                      className={cn(
                        'flex cursor-pointer items-center justify-center rounded-lg border-2 py-2.5 tabular-nums transition-all duration-200',
                        selectedRating === score
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-border hover:border-primary/50 hover:bg-muted',
                        busy && 'cursor-not-allowed opacity-50',
                      )}
                    >
                      <span className="font-medium">{score}</span>
                    </Label>
                    {selectedRating === score && (
                      <div className="bg-primary text-primary-foreground absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full">
                        <CheckIcon className="size-3" strokeWidth={3} />
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="relative">
                <RadioGroupItem value="0" id="rating-0" className="peer sr-only" disabled={busy} />
                <Label
                  htmlFor="rating-0"
                  className={cn(
                    'flex cursor-pointer items-center justify-center rounded-lg border-2 p-2.5 transition-all duration-200',
                    selectedRating === 0
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border hover:border-primary/50 hover:bg-muted',
                    busy && 'cursor-not-allowed opacity-50',
                  )}
                >
                  <span className="font-medium">未评分</span>
                </Label>
                {selectedRating === 0 && (
                  <div className="bg-primary text-primary-foreground absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full">
                    <CheckIcon className="size-3" strokeWidth={3} />
                  </div>
                )}
              </div>
            </RadioGroup>
          </div>

          <div className="text-muted-foreground grid gap-2 text-sm" aria-live="polite">
            {availability.isPending && <LoadingRows count={2} rowClassName="h-7" />}
            {availability.isError && <p>无法读取平台同步配置</p>}
            {visiblePlatforms.length > 0 && (
              <div className="enter-dialog grid grid-cols-2 gap-2">
                {visiblePlatforms.map((platform) => (
                  <GameRatingPlatformButton
                    key={platform.provider}
                    platform={platform}
                    colors={pushColors}
                    rating={selectedRating}
                    disabled={busy}
                    onBind={() => setBindingProvider(platform.provider)}
                    syncing={sync.isPending && sync.variables.provider === platform.provider}
                    onSync={() =>
                      sync.mutate({ provider: platform.provider, rating: selectedRating })
                    }
                  />
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
      {bindingProvider && (
        <GameStatusEntryDialog
          gameId={gameId}
          gameName={gameName}
          provider={bindingProvider}
          onClose={() => setBindingProvider(undefined)}
        />
      )}
    </>
  )
}
