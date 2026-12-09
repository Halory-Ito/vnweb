import { Metadata } from 'next'
import { Suspense } from 'react'

import { GameHomeSkeleton } from '@/features/home'
import { GameHome } from '@/features/home'

export const metadata: Metadata = {
  title: '游戏库',
  description: '游戏主页',
}

export default function Home() {
  return (
    <Suspense fallback={<GameHomeSkeleton />}>
      <GameHome />
    </Suspense>
  )
}
