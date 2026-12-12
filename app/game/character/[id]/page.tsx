'use client'

import { useQuery } from '@tanstack/react-query'
import { AlertCircle, ArrowLeft, SearchX } from 'lucide-react'
import Link from 'next/link'
import { useParams, useSearchParams } from 'next/navigation'

import { getVndbCharacterById } from '@/api'
import { SpoilerText } from '@/components/spoiler-blur'
import { Button } from '@/components/ui/button'
import { BusyLabel } from '@/components/ui/loading'
import { Skeleton } from '@/components/ui/skeleton'
import { buildVndbCharacterInfoRows } from '@/features/character'
import { CharacterQuotes } from '@/features/game'

function CharacterDetailEmptyState({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: typeof AlertCircle
  title: string
  description: string
  children?: React.ReactNode
}) {
  return (
    <div className="mx-auto flex max-h-[100cqh] min-h-[100cqh] w-full items-center justify-center overflow-y-auto p-4 md:p-6">
      <div className="bg-background/80 w-full max-w-xl rounded-2xl border px-6 py-10 text-center shadow-sm backdrop-blur-sm md:px-8">
        <div className="bg-muted text-muted-foreground mx-auto mb-4 flex size-14 items-center justify-center rounded-full border">
          <Icon className="size-7" />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl font-semibold">{title}</h2>
          <p className="text-muted-foreground text-sm leading-6">{description}</p>
        </div>
        {children ? (
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">{children}</div>
        ) : null}
      </div>
    </div>
  )
}

function CharacterDetailSkeleton() {
  return (
    <div className="mx-auto max-h-[100cqh] w-full overflow-y-auto p-4 md:p-6">
      <div className="mb-4">
        <Skeleton className="h-8 w-20" />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
        <div className="rounded-md border p-3">
          <Skeleton className="min-h-96 w-full rounded-md" />
        </div>
        <div className="space-y-4">
          <div className="space-y-2 rounded-md border p-4">
            <Skeleton className="h-8 w-56" />
            <Skeleton className="h-4 w-36" />
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-16 w-full" />
            ))}
          </div>
          <div className="space-y-3 rounded-md border p-4">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
          </div>
        </div>
      </div>
    </div>
  )
}

export default function CharacterDetailPage() {
  const params = useParams<{ id: string }>()
  const searchParams = useSearchParams()
  const gameId = searchParams.get('gameId')
  const numericGameId = Number(gameId)
  const hasValidGameId = Number.isInteger(numericGameId) && numericGameId > 0

  const { data, isLoading, error, refetch, isRefetching } = useQuery({
    queryKey: ['vndb-character', params.id, numericGameId || 0],
    queryFn: () => getVndbCharacterById(params.id, hasValidGameId ? numericGameId : undefined),
    enabled: Boolean(params.id),
  })

  const backHref = gameId ? `/game/info/${gameId}/characters` : '/game/home'

  if (isLoading) return <CharacterDetailSkeleton />

  if (error) {
    return (
      <CharacterDetailEmptyState
        icon={AlertCircle}
        title="人物信息加载失败"
        description="当前无法读取人物资料，请稍后重试。"
      >
        <Button
          type="button"
          variant="outline"
          disabled={isRefetching}
          onClick={() => void refetch()}
        >
          <BusyLabel busy={isRefetching}>重新加载</BusyLabel>
        </Button>
        <Button asChild>
          <Link href={backHref}>
            <ArrowLeft className="size-4" />
            返回
          </Link>
        </Button>
      </CharacterDetailEmptyState>
    )
  }

  if (!data) {
    return (
      <CharacterDetailEmptyState
        icon={SearchX}
        title="未找到人物信息"
        description="这条角色记录可能不存在，或当前链接参数已失效。"
      >
        <Button asChild>
          <Link href={backHref}>
            <ArrowLeft className="size-4" />
            返回
          </Link>
        </Button>
      </CharacterDetailEmptyState>
    )
  }

  return (
    <div className="mx-auto max-h-[100cqh] w-full overflow-y-auto p-4 md:p-6">
      <div className="mb-4">
        <Button asChild variant="outline" size="sm">
          <Link href={backHref}>
            <ArrowLeft className="size-4" />
            返回
          </Link>
        </Button>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
        <div className="game-info-enter-cover rounded-md">
          {data.imageUrl ? (
            <img
              src={data.imageUrl}
              alt={data.name || data.original || data.id}
              className="h-auto w-full rounded-md object-cover transition-transform duration-400 hover:scale-105"
            />
          ) : (
            <div className="text-muted-foreground flex min-h-96 items-center justify-center rounded-md border text-sm">
              暂无图片
            </div>
          )}
        </div>

        <div className="enter-page space-y-4">
          <div className="rounded-md border p-4">
            <div className="text-xl font-semibold">{data.name || data.id}</div>
            {data.original && data.original !== data.name ? (
              <div className="text-muted-foreground mt-1 text-sm">{data.original}</div>
            ) : null}
          </div>

          <div>
            <div className="mb-3 text-base font-medium">基本信息</div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {buildVndbCharacterInfoRows(data).map((row) => (
                <div
                  key={row.label}
                  className="space-y-1 rounded-lg border p-3 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="text-muted-foreground text-xs">{row.label}</div>
                  <div className="text-sm">{row.value}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="enter-page mb-6">
        <div className="mb-3 text-base font-medium">角色简介</div>
        <SpoilerText
          key={data.id}
          enabled={Boolean(data.description?.trim())}
          className="text-muted-foreground text-sm leading-6 whitespace-pre-wrap"
        >
          {data.description || '暂无简介'}
        </SpoilerText>
      </div>

      <div>
        <div className="mb-3 text-base font-medium">角色台词</div>
        <CharacterQuotes characterId={data.id} />
      </div>
    </div>
  )
}
