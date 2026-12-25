'use client'

import { useAtomValue } from 'jotai'
import { AlertCircle, ArrowLeftIcon } from 'lucide-react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useDeferredValue } from 'react'

import AllGame from '../components/all-game'
import GameHomeEmptyState from '../components/empty-home'
import GameHomeSkeleton, { GroupedSkeleton } from '../components/home-skeleton'
import { useGameHome } from '../hooks/use-game-home'
import { getLibraryFolderTitle, resolveLibraryRouteParams } from '../lib/library-grouping'
import { getGameCardList } from '@/api'
import { gameSearchAtom } from '@/atom/global'
import { Button } from '@/components/ui/button'
import { Empty, EmptyDescription, EmptyTitle } from '@/components/ui/empty'
import { BusyLabel } from '@/components/ui/loading'
import { SkeletonTransition } from '@/components/ui/skeleton-transition'
import { GameHeaderControls, useLibraryScrollRestoration } from '@/features/game'
import { useGameStatusNames } from '@/hooks/use-game-status-names'
import { useHydrated } from '@/hooks/use-hydrated'
import { gameLibraryGridDisplayAtom } from '@/lib/settings/game-library-grid-display'
import { gameLibraryGroupAtom } from '@/lib/settings/game-library-group'
import { gameLibraryLayoutAtom } from '@/lib/settings/game-library-layout'

const GameListHome = dynamic(() => import('./game-list-home'), {
  loading: () => <GameHomeSkeleton />,
})
const LibraryFolders = dynamic(() => import('../components/library-folders'), {
  loading: () => <GroupedSkeleton sections={false} />,
})
const GameHomeActions = dynamic(() =>
  import('../components/game-home-actions').then((mod) => mod.GameHomeActions),
)

export type SelectableGameProps = {
  selectedGameIds: string[]
  selectionMode: boolean
  onToggleSelect: (id: string) => void
}

export type GameCardsData = Awaited<ReturnType<typeof getGameCardList>>

export default function GameHome() {
  const layout = useAtomValue(gameLibraryLayoutAtom)
  const hydrated = useHydrated()
  return (
    <SkeletonTransition loading={!hydrated} hasEntrance>
      {!hydrated ? (
        <GameHomeSkeleton />
      ) : layout === 'mixed' ? (
        <GameListHome />
      ) : (
        <GameGridHome hybrid={layout === 'hybrid'} />
      )}
    </SkeletonTransition>
  )
}

function GameGridHome({ hybrid }: { hybrid: boolean }) {
  const searchParams = useSearchParams()
  const { groupBy: linkedGroup, folderKey } = resolveLibraryRouteParams(searchParams)
  const gridDisplay = useAtomValue(gameLibraryGridDisplayAtom)
  const preferredGroup = useAtomValue(gameLibraryGroupAtom)
  const keyword = useDeferredValue(useAtomValue(gameSearchAtom).trim().toLowerCase())
  const isUngroupedGrid = !hybrid && gridDisplay === 'ungrouped'
  const activeFolder = isUngroupedGrid ? undefined : folderKey
  const groupBy = activeFolder === undefined ? preferredGroup : linkedGroup
  const isGroupedGridRoot = !hybrid && !isUngroupedGrid && activeFolder === undefined
  const showGroupedFolders = isGroupedGridRoot && !keyword
  const showSections = gridDisplay === 'sections'
  const hybridHeader = activeFolder === undefined ? 'plain' : 'folder'
  const { data: statusNames } = useGameStatusNames()
  const folderTitle =
    activeFolder === undefined
      ? undefined
      : getLibraryFolderTitle(groupBy, activeFolder, statusNames)
  const home = useGameHome({
    groupBy,
    folderKey: activeFolder,
    foldersOnly: showGroupedFolders && !showSections,
    showGameFilters: !showGroupedFolders,
    keyword,
    needCollections: showGroupedFolders,
  })
  const loading =
    home.gameCardsQuery.isPending || (showGroupedFolders && home.collectionsQuery.isPending)
  const failed =
    home.gameCardsQuery.isLoadingError ||
    (showGroupedFolders && home.collectionsQuery.isLoadingError)
  const refetching =
    home.gameCardsQuery.isRefetching || (showGroupedFolders && home.collectionsQuery.isRefetching)
  const scrollKey = `grid:${hybrid ? 'hybrid' : 'grid'}:${gridDisplay}:${groupBy}:${activeFolder ?? ''}:${keyword}`
  const scrollContainerRef = useLibraryScrollRestoration({
    scrollKey,
    isReady: !loading && !failed,
  })

  if (failed) {
    return (
      <GameHomeEmptyState
        icon={AlertCircle}
        title="加载游戏主页失败"
        description="当前无法获取游戏或收藏数据，请稍后重试。"
      >
        <Button
          type="button"
          variant="outline"
          disabled={refetching}
          onClick={() => {
            void home.gameCardsQuery.refetch()
            if (showGroupedFolders) void home.collectionsQuery.refetch()
          }}
        >
          <BusyLabel busy={refetching}>重新加载</BusyLabel>
        </Button>
        <Button asChild>
          <Link href="/scan">前往扫描游戏</Link>
        </Button>
      </GameHomeEmptyState>
    )
  }

  if (
    !loading &&
    home.gameCards.length === 0 &&
    (isUngroupedGrid || (hybrid && activeFolder === undefined))
  ) {
    return (
      <GameHomeEmptyState
        title="暂无游戏"
        description="当前游戏库还没有数据。可以先扫描目录或手动导入。"
      >
        <Button asChild>
          <Link href="/scan">前往扫描游戏</Link>
        </Button>
      </GameHomeEmptyState>
    )
  }

  return (
    <div
      ref={scrollContainerRef}
      className="@container/library max-h-[100cqh] w-full min-w-0 space-y-6 overflow-x-hidden overflow-y-auto p-3 sm:space-y-8 sm:p-4"
    >
      {activeFolder !== undefined && !hybrid ? (
        <Button asChild variant="outline" size="sm">
          <Link href="/game/home">
            <ArrowLeftIcon /> {showSections ? '返回游戏库' : '返回文件夹'}
          </Link>
        </Button>
      ) : null}
      {isGroupedGridRoot ? (
        <div className="flex items-center">
          <GameHeaderControls className="w-full sm:max-w-72" />
        </div>
      ) : null}
      {showGroupedFolders ? (
        <SkeletonTransition loading={loading} hasEntrance>
          {loading ? (
            <GroupedSkeleton sections={showSections} />
          ) : (
            <LibraryFolders
              games={home.gameCards}
              collections={home.collections}
              groupBy={groupBy}
              showSections={showSections}
              selectedGameIds={home.selectedGameIds}
              selectionMode={home.selectionMode}
              onToggleSelect={home.handleToggleSelect}
              onCreate={() => home.setCreateCollectionOpen(true)}
              onDelete={home.handleRequestDeleteCollection}
            />
          )}
        </SkeletonTransition>
      ) : loading || activeFolder === undefined || home.visibleGames.length > 0 || hybrid ? (
        <AllGame
          loading={loading}
          title={folderTitle}
          headerVariant={hybrid ? hybridHeader : 'card'}
          showSearch={!isGroupedGridRoot}
          gameCards={home.gameFilters.filteredGames}
          filters={home.gameFilters}
          selectedGameIds={home.selectedGameIds}
          selectionMode={home.selectionMode}
          onToggleSelect={home.handleToggleSelect}
        />
      ) : (
        <Empty className="min-h-44">
          <EmptyTitle>{folderTitle}</EmptyTitle>
          <EmptyDescription>该分类下暂无游戏</EmptyDescription>
        </Empty>
      )}

      {!loading && home.hasActions ? <GameHomeActions home={home} /> : null}
    </div>
  )
}
