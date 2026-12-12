'use client'

import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { toast } from 'sonner'

import { getVndbCharactersByGameId } from '@/api'
import { Button } from '@/components/ui/button'
import { EmptyArtwork } from '@/components/ui/empty-artwork'
import { Skeleton } from '@/components/ui/skeleton'
import { enterCards } from '@/lib/content-entrance'

import type { VndbCharacterListItem } from '@/types'

type GameCharactersProps = {
  gameId: number
}

const CHARACTER_GRID_CLASS =
  'grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7'

const CharacterCard = ({ item, onClick }: { item: VndbCharacterListItem; onClick: () => void }) => {
  const displayName = item.name || item.original || item.id

  return (
    <button
      type="button"
      onClick={onClick}
      className="hover:border-primary group relative aspect-9/16 w-full cursor-pointer overflow-hidden rounded-md border text-left transition-colors"
    >
      {item.imageUrl ? (
        <img
          src={item.imageUrl}
          alt={displayName}
          className="h-full w-full origin-top object-cover object-top motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out motion-safe:group-hover:scale-110"
          loading="lazy"
        />
      ) : (
        <div className="text-muted-foreground flex h-full items-center justify-center bg-black/5 text-sm">
          暂无图片
        </div>
      )}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-linear-to-t from-black/70 via-black/40 to-transparent p-2">
        <div className="truncate text-sm font-medium text-white">{displayName}</div>
        {item.original && item.original !== item.name ? (
          <div className="truncate text-xs text-white/85">{item.original}</div>
        ) : null}
      </div>
    </button>
  )
}

export default function GameCharacters({ gameId }: GameCharactersProps) {
  const router = useRouter()

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['game-characters', gameId],
    queryFn: () => getVndbCharactersByGameId(gameId),
    enabled: Boolean(gameId),
  })

  useEffect(() => {
    if (!error) {
      return
    }

    const err = error as {
      response?: { data?: { error?: string } }
      message?: string
    }

    toast.error(err.response?.data?.error || err.message || '加载人物信息失败')
  }, [error])

  if (isLoading) {
    return (
      <div className={CHARACTER_GRID_CLASS} aria-label="正在加载角色列表">
        {Array.from({ length: 7 }, (_, index) => (
          <Skeleton key={index} className="aspect-9/16 w-full rounded-md" />
        ))}
      </div>
    )
  }

  if (isError) {
    return (
      <div className="space-y-3 py-8 text-center">
        <p role="alert" className="text-sm font-medium">
          角色加载失败
        </p>
        <Button type="button" variant="outline" size="sm" onClick={() => void refetch()}>
          重试
        </Button>
      </div>
    )
  }

  const items = data?.items ?? []

  if (!items.length) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
        <EmptyArtwork />
        <p className="text-muted-foreground text-sm">暂无角色</p>
        <Button asChild variant="outline" size="sm" className="rounded-full">
          <Link href={`/character/${gameId}`}>前往角色管理</Link>
        </Button>
      </div>
    )
  }

  return (
    <div ref={enterCards} className={CHARACTER_GRID_CLASS}>
      {items.map((item) => (
        <CharacterCard
          key={item.id}
          item={item}
          onClick={() => {
            router.push(`/game/character/${encodeURIComponent(item.id)}?gameId=${gameId}`)
          }}
        />
      ))}
    </div>
  )
}
