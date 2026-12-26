'use client'

import { useAtomValue } from 'jotai'
import dynamic from 'next/dynamic'

import GameGridHome from '../components/game-grid-home'
import GameHomeSkeleton from '../components/home-skeleton'
import { getGameCardList } from '@/api'
import { SkeletonTransition } from '@/components/ui/skeleton-transition'
import { useHydrated } from '@/hooks/use-hydrated'
import { gameLibraryLayoutAtom } from '@/lib/settings/game-library-layout'

const GameListHome = dynamic(() => import('./game-list-home'), {
  loading: () => <GameHomeSkeleton />,
})

export type SelectableGameProps = {
  selectedGameIds: string[]
  selectionMode: boolean
  onToggleSelect: (id: string) => void
}

export type GameCardsData = Awaited<ReturnType<typeof getGameCardList>>

export default function GameHome() {
  const layout = useAtomValue(gameLibraryLayoutAtom)
  const hydrated = useHydrated()
  return (
    <SkeletonTransition loading={!hydrated} hasEntrance>
      {!hydrated ? (
        <GameHomeSkeleton />
      ) : layout === 'mixed' ? (
        <GameListHome />
      ) : (
        <GameGridHome hybrid={layout === 'hybrid'} />
      )}
    </SkeletonTransition>
  )
}
