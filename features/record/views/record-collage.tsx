'use client'

import { ArrowLeftIcon, SearchIcon, XIcon } from 'lucide-react'
import Link from 'next/link'

import GameCollage from '../components/game-collage'
import { useCollageSelection } from '../hooks/use-collage-selection'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { getProxyImageUrl } from '@/lib/proxy-image'

export default function RecordCollage() {
  const {
    query,
    games,
    matches,
    selected,
    visibleIds,
    keyword,
    setKeyword,
    toggle,
    titles,
    rename,
    clear,
  } = useCollageSelection()
  return (
    <section className="@container mx-auto max-w-5xl space-y-4 pt-3 sm:pt-4">
      <header className="flex flex-wrap items-center gap-2">
        <Button asChild variant="ghost" size="icon" className="size-9">
          <Link href="/record/fun" aria-label="返回" title="返回">
            <ArrowLeftIcon />
          </Link>
        </Button>
        <h2 className="mr-auto font-semibold">游戏九宫格</h2>
        <Button
          variant="ghost"
          className="text-muted-foreground h-9"
          size="sm"
          disabled={!selected.length}
          onClick={clear}
        >
          清空
        </Button>
        <GameCollage games={selected} titles={titles} />
      </header>
      {query.isPending ? (
        <Skeleton className="aspect-square w-full @xl:w-[65%]" />
      ) : query.isError ? (
        <Button variant="outline" onClick={() => query.refetch()}>
          游戏加载失败，重试
        </Button>
      ) : (
        <div className="grid gap-4 @xl:grid-cols-[minmax(0,1.9fr)_minmax(12rem,1fr)] @3xl:gap-6">
          <div className="bg-background/30 grid aspect-square w-full min-w-0 grid-cols-3 grid-rows-3 gap-1.5 overflow-hidden rounded-xl">
            {Array.from({ length: 9 }, (_, i) => {
              const game = selected[i]
              return game ? (
                <div
                  key={game.id}
                  className="bg-muted relative min-w-0 bg-cover bg-center"
                  style={{
                    backgroundImage: game.cover
                      ? 'url("' + getProxyImageUrl(game.cover) + '")'
                      : undefined,
                  }}
                >
                  <button
                    type="button"
                    aria-label={'移除 ' + game.title}
                    onClick={() => toggle(game.id)}
                    className="absolute top-1 right-1 cursor-pointer rounded-full bg-black/60 p-1 text-white"
                  >
                    <XIcon className="size-4" />
                  </button>
                  <Input
                    aria-label={game.title + ' 的自定义标题'}
                    placeholder="自定义标题"
                    value={titles[game.id] ?? ''}
                    onChange={(event) => rename(game.id, event.target.value)}
                    className="absolute inset-x-0 bottom-0 h-8 rounded-none border-0 bg-black/65 px-1 text-center text-xs text-white placeholder:text-white/75 md:text-xs dark:bg-black/65"
                  />
                </div>
              ) : (
                <div
                  key={i}
                  className="bg-muted/75 text-muted-foreground/70 grid place-items-center text-2xl tabular-nums"
                >
                  {i + 1}
                </div>
              )
            })}
          </div>
          <aside
            aria-label="选择游戏"
            className="flex max-h-[50dvh] min-h-0 min-w-0 flex-col gap-2 overflow-hidden @xl:h-0 @xl:max-h-none @xl:min-h-full"
          >
            <div className="relative shrink-0">
              <SearchIcon className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
              <Input
                type="search"
                aria-label="搜索游戏"
                placeholder="搜索游戏"
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                className="h-9 pl-9"
              />
            </div>
            <div className="min-h-0 space-y-0.5 overflow-y-auto overscroll-contain @xl:flex-1">
              {!matches.length && (
                <p className="text-muted-foreground py-6 text-center text-sm">
                  {games.length ? '没有匹配的游戏' : '游戏库为空'}
                </p>
              )}
              {matches.map((game) => {
                const index = visibleIds.indexOf(game.id)
                return (
                  <Button
                    key={game.id}
                    variant="ghost"
                    aria-pressed={index >= 0}
                    disabled={index < 0 && selected.length === 9}
                    onClick={() => toggle(game.id)}
                    title={game.title}
                    className="aria-pressed:bg-accent text-muted-foreground aria-pressed:text-foreground h-9 w-full justify-start gap-2 px-2"
                  >
                    <span className="text-muted-foreground w-5 shrink-0">
                      {index >= 0 ? index + 1 : '+'}
                    </span>
                    <span className="truncate">{game.title}</span>
                  </Button>
                )
              })}
            </div>
          </aside>
        </div>
      )}
    </section>
  )
}
