'use client'

import { useParams } from 'next/navigation'

import GameInfoSkeleton from '@/features/game/components/info/game-info-skeleton'

export default function Loading() {
  const params = useParams<{ id?: string }>()
  return (
    <div className="mx-auto max-h-[100cqh] w-full overflow-y-auto">
      <GameInfoSkeleton gameId={params?.id} />
    </div>
  )
}
