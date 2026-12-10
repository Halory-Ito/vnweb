import { useSetAtom } from 'jotai'
import { usePathname, useRouter } from 'next/navigation'

import { gameSearchAtom } from '@/atom/global'

const GAME_INFO_TABS = [
  'overview',
  'characters',
  'cg',
  'screenshots',
  'pv',
  'ost',
  'record',
  'achievements',
  'memory',
  'quote',
  'guide',
  'pilgrimage',
]

export function useGameInfoTabs(gameId: number) {
  const pathname = usePathname()
  const segment = pathname.split('/')[4]
  const router = useRouter()
  const setGameSearch = useSetAtom(gameSearchAtom)
  const currentTab = segment && GAME_INFO_TABS.includes(segment) ? segment : 'overview'

  const handleTabChange = (value: string) => {
    if (!GAME_INFO_TABS.includes(value) || value === currentTab) return
    // Tab URLs share the same server layout and have no server-rendered page content.
    window.history.pushState(null, '', `/game/info/${gameId}/${value}`)
  }

  const searchGame = (value: string) => {
    setGameSearch(value)
    router.push('/game/home')
  }

  return { currentTab, handleTabChange, searchGame }
}
