'use client'

import { ArrowLeftIcon } from 'lucide-react'
import Link from 'next/link'
import { use } from 'react'

import { Button } from '@/components/ui/button'
import { CharacterFolderDetailView } from '@/features/character'

export default function CharacterFolderDetailPage({
  params,
}: {
  params: Promise<{ gameId: string }>
}) {
  const { gameId: gameIdParam } = use(params)
  const gameId = Number(gameIdParam)

  if (!Number.isInteger(gameId) || gameId <= 0) {
    return (
      <div className="flex h-full min-h-[50vh] flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="text-sm font-medium">无效的游戏 ID</p>
        <Button asChild variant="outline" size="sm">
          <Link href="/character">
            <ArrowLeftIcon />
            返回角色管理
          </Link>
        </Button>
      </div>
    )
  }

  return <CharacterFolderDetailView gameId={gameId} />
}
