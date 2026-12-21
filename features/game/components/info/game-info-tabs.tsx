'use client'

import dynamic from 'next/dynamic'

import { useGameInfoTabs } from '../../hooks/use-game-info-tabs'
import GameOverview from './game-overview'
import * as Loading from './game-tab-skeletons'
import { PvGridSkeleton } from '@/components/pv-grid-skeleton'
import { DetailSkeleton } from '@/components/ui/loading'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

import type { GameDetail } from '@/types'

const GameAchievements = dynamic(() => import('./game-achievements'), {
  loading: Loading.AchievementsSkeleton,
})
const GameCg = dynamic(() => import('./game-cg'), { loading: Loading.CgSkeleton })
const GameCharacters = dynamic(() => import('./game-characters'), {
  loading: Loading.CharactersSkeleton,
})
const GameMemory = dynamic(() => import('./game-memory'), { loading: Loading.MemorySkeleton })
const GameOST = dynamic(() => import('./game-ost'), { loading: Loading.OSTSkeleton })
const GamePilgrimage = dynamic(() => import('./game-pilgrimage'), {
  loading: Loading.PilgrimageTabSkeleton,
})
const GamePV = dynamic(() => import('./game-pv'), { loading: PvGridSkeleton })
const GameQuote = dynamic(() => import('./game-quote'), { loading: Loading.QuoteSkeleton })
const GameRecord = dynamic(() => import('./game-record'), { loading: Loading.RecordSkeleton })
const GameScreenshots = dynamic(() => import('./game-screenshots'), {
  loading: Loading.ScreenshotsSkeleton,
})
const GameGuideView = dynamic(() => import('@/features/guide').then((mod) => mod.GameGuideView), {
  loading: DetailSkeleton,
})

export default function GameInfoTabs({ game }: { game: GameDetail }) {
  const { currentTab, handleTabChange, searchGame } = useGameInfoTabs(game.id)

  return (
    <Tabs value={currentTab} onValueChange={handleTabChange} className="mx-auto w-full">
      <div className="game-info-enter-tabs -mx-4 scrollbar-none overflow-x-auto px-4 md:mx-0 md:px-0">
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
      <TabsContent value="characters">
        <GameCharacters gameId={game.id} />
      </TabsContent>
      <TabsContent value="cg">
        <GameCg gameId={game.id} />
      </TabsContent>
      <TabsContent value="screenshots">
        <GameScreenshots key={game.id} gameId={game.id} />
      </TabsContent>
      <TabsContent value="pv">
        <GamePV gameId={game.id} />
      </TabsContent>
      <TabsContent value="ost">
        <GameOST key={game.id} gameId={game.id} cover={game.cover} bg={game.bg} />
      </TabsContent>
      <TabsContent value="record">
        <GameRecord gameId={game.id} />
      </TabsContent>
      <TabsContent value="achievements">
        <GameAchievements key={game.id} gameId={game.id} />
      </TabsContent>
      <TabsContent value="memory">
        <GameMemory gameId={game.id} />
      </TabsContent>
      <TabsContent value="quote">
        <GameQuote gameId={game.id} />
      </TabsContent>
      <TabsContent value="guide">
        <GameGuideView gameId={game.id} />
      </TabsContent>
      <TabsContent value="pilgrimage">
        <GamePilgrimage key={game.id} gameId={game.id} externalSourceIds={game.externalSourceIds} />
      </TabsContent>
    </Tabs>
  )
}
