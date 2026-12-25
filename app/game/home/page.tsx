import { HydrationBoundary, QueryClient, dehydrate } from '@tanstack/react-query'
import { Metadata } from 'next'
import { Suspense } from 'react'

import { GameHome, GameHomeSkeleton } from '@/features/home'
import { getServerGameCardList } from '@/lib/server/game-card-list'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: '游戏库',
  description: '游戏主页',
}

async function GameHomeHydrated() {
  const queryClient = new QueryClient()
  try {
    const cards = await getServerGameCardList(true)
    queryClient.setQueryData(['game-cards', true], cards)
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
