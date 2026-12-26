import { HydrationBoundary, QueryClient, dehydrate } from '@tanstack/react-query'
import { Metadata } from 'next'
import { Suspense } from 'react'

import { GameHome, GameHomeSkeleton } from '@/features/home'
import { DEFAULT_GAME_LIBRARY_PAGE_SIZE } from '@/lib/game-library-grouping'
import { getGameLibraryCardsInfiniteKey } from '@/lib/game-library-queries'
import { getServerGameCardList, paginateGameCardList } from '@/lib/server/game-card-list'
import { readGameStatusSettings } from '@/lib/server/game-status-settings'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: '游戏库',
  description: '游戏主页',
}

async function GameHomeHydrated() {
  const queryClient = new QueryClient()
  try {
    const [cards, statusSettings] = await Promise.all([
      getServerGameCardList(true),
      readGameStatusSettings(),
    ])
    queryClient.setQueryData(['game-cards', true], cards)
    const firstPage = paginateGameCardList(
      cards,
      {
        page: 1,
        pageSize: DEFAULT_GAME_LIBRARY_PAGE_SIZE,
        sort: 'last_run',
        order: 'desc',
      },
      statusSettings.names,
    )
    queryClient.setQueryData(
      getGameLibraryCardsInfiniteKey({
        includeNsfw: true,
        sort: 'last_run',
        order: 'desc',
        pageSize: DEFAULT_GAME_LIBRARY_PAGE_SIZE,
      }),
      {
        pages: [firstPage],
        pageParams: [1],
      },
    )
  } catch (error) {
    console.error('Prefetch game card list failed:', error)
  }

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <GameHome />
    </HydrationBoundary>
  )
}

export default function Home() {
  return (
    <Suspense fallback={<GameHomeSkeleton />}>
      <GameHomeHydrated />
    </Suspense>
  )
}
