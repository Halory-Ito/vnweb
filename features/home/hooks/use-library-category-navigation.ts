import { useQuery } from '@tanstack/react-query'
import { useAtomValue } from 'jotai'

import { useLibraryFolderLogos } from './use-library-folder-logos'
import { useLibraryFolders } from './use-library-folders'
import { showNsfwAtom } from '@/atom/global'
import { gameLibraryCardsQuery, gameLibraryCollectionsQuery } from '@/lib/game-library-queries'
import { gameLibraryGroupAtom } from '@/lib/settings/game-library-group'

export function useLibraryCategoryNavigation() {
  const includeNsfw = useAtomValue(showNsfwAtom)
  const groupBy = useAtomValue(gameLibraryGroupAtom)
  const logos = useLibraryFolderLogos(true)
  const games = useQuery(gameLibraryCardsQuery(includeNsfw))
  const collections = useQuery(gameLibraryCollectionsQuery)
  const { groupedFolders, customFolders } = useLibraryFolders(
    games.data ?? [],
    collections.data ?? [],
    groupBy,
  )

  return {
    folders: [
      ...groupedFolders.map((folder) => ({
        ...folder,
        localOnly: false,
        logo: folder.canSetLogo ? logos?.[folder.href] : undefined,
      })),
      ...customFolders.map((folder) => ({
        ...folder,
        canSetLogo: true,
        localOnly: true,
        logo: logos?.[folder.href],
      })),
    ],
    isPending: games.isPending || collections.isPending,
  }
}
