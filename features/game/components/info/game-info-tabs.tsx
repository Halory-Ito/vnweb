'use client'

import dynamic from 'next/dynamic'

import { useGameInfoTabs } from '../../hooks/use-game-info-tabs'
import GameOverview from './game-overview'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

import type { GameDetail } from '@/types'

function TabLoading() {
  return <Skeleton className="h-32 w-full rounded-lg" aria-busy="true" />
}

const GameAchievements = dynamic(() => import('./game-achievements'), { loading: TabLoading })
const GameCg = dynamic(() => import('./game-cg'), { loading: TabLoading })
const GameCharacters = dynamic(() => import('./game-characters'), { loading: TabLoading })
const GameMemory = dynamic(() => import('./game-memory'), { loading: TabLoading })
const GameOST = dynamic(() => import('./game-ost'), { loading: TabLoading })
const GamePilgrimage = dynamic(() => import('./game-pilgrimage'), { loading: TabLoading })
const GamePV = dynamic(() => import('./game-pv'), { loading: TabLoading })
const GameQuote = dynamic(() => import('./game-quote'), { loading: TabLoading })
const GameRecord = dynamic(() => import('./game-record'), { loading: TabLoading })
const GameScreenshots = dynamic(() => import('./game-screenshots'), { loading: TabLoading })
const GameGuideView = dynamic(() => import('@/features/guide').then((mod) => mod.GameGuideView), {
  loading: TabLoading,
})

export default function GameInfoTabs({ game }: { game: GameDetail }) {
  const { currentTab, handleTabChange, searchGame } = useGameInfoTabs(game.id)

  return (
    <Tabs value={currentTab} onValueChange={handleTabChange} className="mx-auto w-full">
      <div className="-mx-4 scrollbar-none overflow-x-auto px-4 md:mx-0 md:px-0">
        <TabsList className="mx-auto w-max dark:bg-transparent">
          <TabsTrigger value="overview">概览</TabsTrigger>
          <TabsTrigger value="characters">相关人物</TabsTrigger>
          <TabsTrigger value="cg">CG</TabsTrigger>
          <TabsTrigger value="screenshots">截图</TabsTrigger>
          <TabsTrigger value="pv">PV</TabsTrigger>
          <TabsTrigger value="ost">OST</TabsTrigger>
          <TabsTrigger value="record">记录</TabsTrigger>
          <TabsTrigger value="achievements">成就</TabsTrigger>
          <TabsTrigger value="memory">回忆</TabsTrigger>
          <TabsTrigger value="quote">摘录</TabsTrigger>
          <TabsTrigger value="guide">攻略</TabsTrigger>
          <TabsTrigger value="pilgrimage">圣地巡礼</TabsTrigger>
        </TabsList>
      </div>
      <TabsContent value="overview" className="game-info-tab-panel">
        <GameOverview game={game} onSearch={searchGame} />
      </TabsContent>
      <TabsContent value="characters" className="game-info-tab-panel">
        <GameCharacters gameId={game.id} />
      </TabsContent>
      <TabsContent value="cg" className="game-info-tab-panel">
        <GameCg gameId={game.id} />
      </TabsContent>
      <TabsContent value="screenshots" className="game-info-tab-panel">
        <GameScreenshots key={game.id} gameId={game.id} />
      </TabsContent>
      <TabsContent value="pv" className="game-info-tab-panel">
        <GamePV gameId={game.id} />
      </TabsContent>
      <TabsContent value="ost" className="game-info-tab-panel">
        <GameOST key={game.id} gameId={game.id} cover={game.cover} bg={game.bg} />
      </TabsContent>
      <TabsContent value="record" className="game-info-tab-panel">
        <GameRecord gameId={game.id} />
      </TabsContent>
      <TabsContent value="achievements" className="game-info-tab-panel">
        <GameAchievements key={game.id} gameId={game.id} />
      </TabsContent>
      <TabsContent value="memory" className="game-info-tab-panel">
        <GameMemory gameId={game.id} />
      </TabsContent>
      <TabsContent value="quote" className="game-info-tab-panel">
        <GameQuote gameId={game.id} />
      </TabsContent>
      <TabsContent value="guide" className="game-info-tab-panel">
        <GameGuideView gameId={game.id} />
      </TabsContent>
      <TabsContent value="pilgrimage" className="game-info-tab-panel">
        <GamePilgrimage key={game.id} gameId={game.id} externalSourceIds={game.externalSourceIds} />
      </TabsContent>
    </Tabs>
  )
}
