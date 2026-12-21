'use client'

import { useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { EmptyArtwork } from '@/components/ui/empty-artwork'
import { PvManageContent, PvPlayback, usePvGrid } from '@/features/pv'

export default function GamePV({ gameId }: { gameId: number }) {
  const [selectedId, select] = useState<number | null>(null)
  const { items, query, hasMore, observeBottom } = usePvGrid({
    gameId,
    keyword: '',
    category: null,
    style: '',
    year: '',
    character: '',
    purpose: '',
    source: '',
  })
  const selected = items.find((item) => item.id === selectedId)
  if (query.isSuccess && !items.length)
    return (
      <div
        data-tab-empty
        className="flex min-h-48 flex-col items-center justify-center gap-3 py-6 text-center"
      >
        <EmptyArtwork />
        <p className="text-muted-foreground text-sm">暂无 PV</p>
      </div>
    )
  return (
    <>
      <PvManageContent
        items={items}
        activeCategory={null}
        hasMore={hasMore}
        isLoading={query.isLoading}
        isError={query.isError}
        onRetry={() => void query.refetch()}
        onSelect={(item) => select(item.id)}
        bottomRef={observeBottom}
      />
      {query.isFetchNextPageError && (
        <Button
          type="button"
          variant="outline"
          className="mx-auto mt-3 flex"
          onClick={() => void query.fetchNextPage()}
        >
          重新加载更多 PV
        </Button>
      )}
      {selected && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) select(null)
          }}
        >
          <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
            <DialogHeader>
              <DialogTitle className="pr-6">{selected.name}</DialogTitle>
              <DialogDescription>{selected.gameNameCn || selected.gameName}</DialogDescription>
            </DialogHeader>
            <div className="bg-muted relative grid aspect-video min-w-0 overflow-hidden rounded-xl border">
              <PvPlayback item={selected} autoPlay />
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}
