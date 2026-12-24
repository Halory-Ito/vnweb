import { Loader2Icon } from 'lucide-react'

import { useOstPlaylistResults } from '../hooks/use-ost-playlist-results'
import { type OstSearchSession, useOstSearchResults } from '../hooks/use-ost-search-results'
import { OstSearchResultsTable } from './ost-search-results-table'
import { Pagination } from '@/components/custom-pagination'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

import type { UnifiedSearchResult } from '../types'

export function OstSearchResultsDialog({
  session,
  open,
  onOpenChange,
  onSelect,
}: {
  session: OstSearchSession
  open: boolean
  onOpenChange: (open: boolean) => void
  onSelect: (albums: UnifiedSearchResult[]) => void
}) {
  const isPlaylist = session.kind === 'playlist'
  const isLibrary = session.kind !== 'album'
  const albumState = useOstSearchResults(session, open)
  const playlistState = useOstPlaylistResults(session, open)
  const selected = isLibrary ? playlistState.selected : albumState.selected
  const isFetching = isLibrary ? playlistState.isFetching : albumState.isFetching
  const close = () => {
    albumState.reset()
    playlistState.reset()
    onOpenChange(false)
  }
  const playlistUser = isLibrary ? playlistState.user : undefined
  const title = isPlaylist
    ? playlistUser?.nickname
      ? `${playlistUser.nickname} 的歌单`
      : '歌单列表'
    : session.kind === 'collection'
      ? playlistUser?.nickname
        ? `${playlistUser.nickname} 收藏的专辑`
        : '收藏的专辑'
      : '搜索结果'

  return (
    <Dialog open={open} onOpenChange={(value) => (value ? onOpenChange(value) : close())}>
      <DialogContent
        aria-describedby={undefined}
        className="flex max-h-[85dvh] flex-col overflow-hidden p-4 sm:max-w-2xl sm:p-6"
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span>{title}</span>
            {isFetching ? (
              <Loader2Icon
                className="text-muted-foreground size-4 animate-spin"
                aria-label="加载中"
              />
            ) : null}
          </DialogTitle>
        </DialogHeader>
        <div
          ref={isLibrary ? playlistState.scrollRef : albumState.scrollRef}
          className="min-h-0 min-w-0 flex-1 overflow-y-auto"
        >
          <OstSearchResultsTable
            isPlaylist={isPlaylist}
            items={isLibrary ? playlistState.items : albumState.pageResults}
            isFetching={isFetching}
            isError={isLibrary ? playlistState.isError : albumState.isError}
            emptyText={
              isPlaylist ? '暂无歌单' : isLibrary ? '暂无收藏的专辑' : '当前页暂无更多专辑'
            }
            isSelected={isLibrary ? playlistState.isSelected : albumState.isSelected}
            onToggle={isLibrary ? playlistState.toggleAlbum : albumState.toggleAlbum}
            onRetry={isLibrary ? playlistState.retry : albumState.retry}
          />
          {isLibrary && playlistState.isFetchingNextPage ? (
            <Loader2Icon
              aria-label={isPlaylist ? '加载更多歌单' : '加载更多收藏专辑'}
              className="text-muted-foreground mx-auto mt-3 size-5 animate-spin"
            />
          ) : isLibrary &&
            (playlistState.isFetchNextPageError ||
              (playlistState.hasNextPage && typeof IntersectionObserver === 'undefined')) ? (
            <Button
              type="button"
              variant="outline"
              className="mx-auto mt-3 flex"
              onClick={playlistState.loadMore}
            >
              {playlistState.isFetchNextPageError ? '重试加载' : '加载更多'}
            </Button>
          ) : isLibrary && playlistState.hasNextPage ? (
            <div ref={playlistState.bottomRef} className="h-px" aria-hidden="true" />
          ) : null}
        </div>
        {!isLibrary && albumState.showPagination ? (
          <Pagination
            page={albumState.page}
            pageSize={albumState.pageSize}
            total={albumState.total}
            totalPages={albumState.totalPages}
            itemUnit="张"
            itemName="专辑"
            onPageChange={albumState.changePage}
            onPageSizeChange={albumState.changePageSize}
          />
        ) : null}
        <DialogFooter>
          <Button variant="outline" onClick={close}>
            取消
          </Button>
          <Button
            disabled={!selected.length}
            onClick={() => {
              const picked = selected
              close()
              onSelect(picked)
            }}
          >
            确认选择（{selected.length}）
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
