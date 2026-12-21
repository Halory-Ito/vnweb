'use client'

import { ArrowLeftIcon, Undo2Icon } from 'lucide-react'
import Link from 'next/link'

import TierExport from '../components/tier-export'
import TierFilters from '../components/tier-filters'
import TierPicker from '../components/tier-picker'
import TierWindow from '../components/tier-window'
import { tiers, useGameTiers } from '../hooks/use-game-tiers'
import { useTierDragMotion } from '../hooks/use-tier-drag-motion'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { EmptyArtwork } from '@/components/ui/empty-artwork'
import { SkeletonFade } from '@/components/ui/skeleton-fade'

export default function RecordTiers() {
  const t = useGameTiers()
  const motion = useTierDragMotion(t)
  return (
    <section
      data-record-tiers
      ref={motion.board}
      onPointerDown={motion.start}
      onClickCapture={motion.click}
      className="@container relative mx-auto flex min-h-[33rem] w-full max-w-7xl flex-1 flex-col gap-3 pt-3 sm:pt-4"
    >
      <header className="relative flex flex-wrap items-center gap-2">
        <Button asChild size="icon" variant="ghost" className="size-9">
          <Link href="/record/fun" aria-label="返回">
            <ArrowLeftIcon />
          </Link>
        </Button>
        <h2 className="mr-auto font-semibold">从拉到夯</h2>
        <SkeletonFade
          loading={t.pickerPending}
          className="h-9 w-24 dark:bg-white/15"
          label="正在加载自选游戏"
        />
        {!t.pickerPending && t.query.data ? (
          <TierPicker games={t.query.data} pool={t.pool} onApply={t.applyPool} />
        ) : null}
        <TierFilters filters={t.filters} />
        <TierExport rows={t.rows} disabled={t.pickerPending || !!t.dragged || t.query.isError} />
        <Button className="h-9" variant="outline" disabled={!t.canUndo} onClick={t.undo}>
          <Undo2Icon />
          撤销
        </Button>
      </header>
      <SkeletonFade
        loading={t.query.isPending}
        className="h-96 dark:bg-white/15"
        label="正在加载评价榜"
      />
      {t.query.isPending ? null : t.query.isError ? (
        <Button variant="outline" onClick={() => t.query.refetch()}>
          加载失败，重试
        </Button>
      ) : !t.query.data?.length ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
          <EmptyArtwork />
          游戏库为空
        </div>
      ) : (
        <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)_auto] gap-4 @2xl:grid-cols-[minmax(0,1fr)_clamp(13rem,30cqw,22rem)] @2xl:grid-rows-1">
          <div className="grid min-h-0 grid-rows-5 gap-1.5 overflow-hidden rounded-xl">
            {t.board.map(({ name, color, games }) => (
              <section
                key={name}
                aria-label={name}
                data-tier-drop={name}
                data-dragging={!!t.dragged}
                className="bg-card/70 data-[dragging=true]:hover:bg-primary/20 flex min-h-0"
              >
                <h3
                  style={{ backgroundColor: color }}
                  className="flex w-16 shrink-0 flex-col items-center justify-center font-bold text-zinc-950 @2xl:w-20 @2xl:text-lg"
                >
                  {name}
                  <span className="text-xs font-normal opacity-65">{games.length}</span>
                </h3>
                <div className="[container-type:size] min-w-0 flex-1 p-1.5">
                  <TierWindow games={games} dragged={t.dragged} select={t.select} />
                </div>
              </section>
            ))}
          </div>
          <section
            aria-label="待评价游戏"
            data-tier-drop=""
            data-dragging={!!t.dragged}
            className="data-[dragging=true]:hover:bg-primary/15 flex min-h-0 min-w-0 flex-col gap-2 rounded-xl"
          >
            {t.matches.length ? (
              <TierWindow games={t.matches} pending dragged={t.dragged} select={t.select} />
            ) : (
              <p className="text-muted-foreground grid flex-1 place-items-center py-3 text-center text-sm">
                {t.pool?.length === 0
                  ? '暂无可用的自选游戏'
                  : t.remaining.length
                    ? '没有匹配的游戏'
                    : '全部评价完成'}
              </p>
            )}
          </section>
        </div>
      )}
      <Dialog
        open={!!t.active}
        onOpenChange={(open) => {
          if (!open) t.select(undefined)
        }}
      >
        <DialogContent className="sm:max-w-md" aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle className="pr-6">{t.active?.title}</DialogTitle>
          </DialogHeader>
          {t.active && (
            <div className="grid gap-2">
              {tiers.map(([name, color]) => (
                <Button
                  key={name}
                  variant="outline"
                  className="aria-pressed:bg-accent h-10 justify-start"
                  aria-pressed={t.ratings[t.active!.id] === name}
                  onClick={() => t.rate(t.active!.id, name)}
                >
                  <span className="size-3 rounded-full" style={{ backgroundColor: color }} />
                  {name}
                </Button>
              ))}
              {t.ratings[t.active.id] && (
                <Button variant="ghost" onClick={() => t.rate(t.active!.id)}>
                  移回待评价
                </Button>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  )
}
