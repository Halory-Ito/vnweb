'use client'

import GameHomeGrid from './game-home-grid'
import { Skeleton } from '@/components/ui/skeleton'
import { DEFAULT_LAYOUT_SETTINGS } from '@/lib/settings/layout-settings'

export function GameGridSkeleton() {
  return (
    <GameHomeGrid loading>
      {Array.from({ length: 16 }, (_, index) => (
        <div key={index} className="min-w-0 p-1">
          <Skeleton
            className="aspect-3/4 w-full"
            style={{
              borderRadius:
                'var(--game-card-radius, ' + DEFAULT_LAYOUT_SETTINGS.gameCardRadius + 'px)',
            }}
          />
          <div
            className="mt-2.5 py-0.5"
            style={{ display: 'var(--game-card-title-display, block)' }}
          >
            <Skeleton className="mx-auto h-4 w-3/4" />
          </div>
        </div>
      ))}
    </GameHomeGrid>
  )
}
