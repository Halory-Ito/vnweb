import { useAtomValue } from 'jotai'
import { useMemo } from 'react'

import { GameHomeActions } from '../components/game-home-actions'
import LibraryFolderContextMenu from '../components/library-folder-context-menu'
import { useGameHome } from '../hooks/use-game-home'
import { GameHeaderControls } from '@/features/game'
import { GameSidebarContent } from '@/features/game'
import { useGameSidebar } from '@/features/game'
import { useLibraryScrollRestoration } from '@/features/game'
import { gameLibraryGroupAtom } from '@/lib/settings/game-library-group'

export default function GameListHome() {
  const query = useGameSidebar()
  const groupBy = useAtomValue(gameLibraryGroupAtom)
  const listGameIds = useMemo(() => {
    if (!query.data) return undefined
    return [...new Set(query.data.items.flatMap(({ items }) => items.map(({ id }) => id)))]
  }, [query.data])
  const home = useGameHome({
    groupBy,
    foldersOnly: false,
    showGameFilters: false,
    keyword: '',
    listGameIds,
  })
  const createCollection = () => home.setCreateCollectionOpen(true)
  const scrollContainerRef = useLibraryScrollRestoration({
    scrollKey: `list:${groupBy}`,
    isReady: !query.isLoading,
  })

  return (
    <div
      ref={scrollContainerRef}
      className="flex h-[100cqh] min-w-0 flex-col overflow-y-auto p-2 sm:p-4"
    >
      <div className="shrink-0 px-2 pb-1">
        <GameHeaderControls className="w-full sm:max-w-72" />
      </div>
      <div className="shrink-0">
        <GameSidebarContent {...query} onCreateCollection={createCollection} />
      </div>
      <LibraryFolderContextMenu onCreate={createCollection}>
        <div role="region" aria-label="游戏列表操作" tabIndex={0} className="min-h-8 flex-1" />
      </LibraryFolderContextMenu>
      <GameHomeActions home={home} />
    </div>
  )
}
