'use client'

import { FolderOpenIcon, ImageIcon } from 'lucide-react'

import { useGameScreenshots } from '../../hooks/use-game-screenshots'
import { GameScreenshotViewerDialog } from './game-screenshot-viewer-dialog'
import { GameScreenshotsToolbar } from './game-screenshots-toolbar'
import { Button } from '@/components/ui/button'
import { EmptyArtwork } from '@/components/ui/empty-artwork'
import { Skeleton } from '@/components/ui/skeleton'
import { enterCards } from '@/lib/content-entrance'

const SCREENSHOT_GRID_CLASS = 'grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'

export default function GameScreenshots({ gameId }: { gameId: number }) {
  const screenshots = useGameScreenshots(gameId)
  const { data } = screenshots

  if (screenshots.isLoading) {
    return (
      <div className="space-y-4" aria-label="正在加载截图列表">
        <Skeleton className="h-9 w-full rounded-lg" />
        <div className={SCREENSHOT_GRID_CLASS}>
          {Array.from({ length: 8 }, (_, index) => (
            <Skeleton key={index} className="aspect-video w-full rounded-xl" />
          ))}
        </div>
      </div>
    )
  }

  if (screenshots.isError && !data) {
    return (
      <div className="space-y-3 py-8 text-center">
        <p role="alert" className="text-sm font-medium">
          截图加载失败
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void screenshots.handleRefresh()}
        >
          重试
        </Button>
      </div>
    )
  }

  const rootDirectory = data?.rootDirectory ?? ''
  const matchMode = data?.matchMode ?? 'subfolder'
  const directoryExists = data?.directoryExists ?? false

  if (!rootDirectory) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
        <EmptyArtwork />
        <p className="text-muted-foreground text-sm">尚未设置截图根目录</p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={screenshots.isBusy}
          onClick={() => void screenshots.handlePickRootDirectory()}
        >
          <FolderOpenIcon data-icon="inline-start" />
          选择截图根目录
        </Button>
      </div>
    )
  }

  return (
    <section aria-label="游戏截图" className="flex flex-col gap-4">
      <GameScreenshotsToolbar
        rootDirectory={rootDirectory}
        matchMode={matchMode}
        keywordDraft={screenshots.keywordDraft}
        hasKeywordChanged={screenshots.hasKeywordChanged}
        sortMode={screenshots.sortMode}
        totalCount={screenshots.totalCount}
        isBusy={screenshots.isBusy}
        isFetching={screenshots.isFetching}
        onPickRootDirectory={() => void screenshots.handlePickRootDirectory()}
        onMatchModeChange={screenshots.handleMatchModeChange}
        onKeywordDraftChange={screenshots.setKeywordDraft}
        onApplyKeyword={screenshots.handleApplyKeyword}
        onClearKeyword={screenshots.handleClearKeyword}
        onToggleSort={screenshots.handleToggleSort}
        onRefresh={() => void screenshots.handleRefresh()}
      />

      {!directoryExists ? (
        <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
          <EmptyArtwork />
          <p className="text-muted-foreground text-sm">当前截图根目录不存在或无法访问</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={screenshots.isBusy}
            onClick={() => void screenshots.handlePickRootDirectory()}
          >
            <FolderOpenIcon data-icon="inline-start" />
            重新选择根目录
          </Button>
        </div>
      ) : screenshots.visibleItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
          <EmptyArtwork />
          <p className="text-muted-foreground text-sm">未匹配到游戏截图</p>
        </div>
      ) : (
        <>
          <div ref={enterCards} className={SCREENSHOT_GRID_CLASS}>
            {screenshots.visibleItems.map((item) => {
              const hasImage = Boolean(item.url) && !screenshots.failedIds.includes(item.id)
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-haspopup="dialog"
                  onClick={(event) => screenshots.openViewer(item.id, event.currentTarget)}
                  className="group hover:border-primary/60 relative aspect-video w-full cursor-pointer overflow-hidden rounded-xl border text-left transition-colors"
                >
                  {hasImage ? (
                    <img
                      src={item.url}
                      alt={item.name}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-105"
                      onError={() => screenshots.markImageFailed(item.id)}
                    />
                  ) : (
                    <div className="text-muted-foreground flex h-full items-center justify-center">
                      <ImageIcon className="size-8 opacity-45" />
                    </div>
                  )}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-linear-to-t from-black/75 via-black/35 to-transparent p-2.5">
                    <div className="truncate text-sm font-medium text-white">{item.name}</div>
                  </div>
                </button>
              )
            })}
          </div>

          {screenshots.hasMore ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="self-center"
              onClick={screenshots.handleLoadMore}
            >
              显示更多
            </Button>
          ) : null}
        </>
      )}

      <GameScreenshotViewerDialog
        item={screenshots.viewingItem}
        currentIndex={screenshots.viewingIndex}
        totalCount={screenshots.totalCount}
        onClose={screenshots.closeViewer}
        onCloseAutoFocus={screenshots.restoreViewerFocus}
        onPrev={() => screenshots.stepViewer(-1)}
        onNext={() => screenshots.stepViewer(1)}
      />
    </section>
  )
}
