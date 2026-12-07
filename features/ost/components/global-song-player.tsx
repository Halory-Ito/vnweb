'use client'

import { useAtom, useAtomValue } from 'jotai'
import { useCallback, useEffect, useRef, useState } from 'react'

import { useHeaderLyricsSync } from '../hooks/use-header-lyrics-sync'
import { usePlayerDrag } from '../hooks/use-player-drag'
import { useGlobalSongPlayer } from '../hooks/use-song-player'
import {
  effectiveFloatingPlayerHiddenAtom,
  headerLyricsEnabledAtom,
  playerHeaderCommandAtom,
} from '../lib/header-lyrics'
import { playerFormAtom, resolvePlayerFormId } from '../lib/player-forms'
import { PlayerFloatingCard } from './player-floating-card'
import { type DrawerTab } from './player-floating-drawer'
import { PlayerFullscreen } from './player-fullscreen'
import { PlayerLiquidCard } from './player-liquid-card'
import { PlayerLiquidMini } from './player-liquid-mini'
import { PlayerMiniBar } from './player-mini-bar'

import type { OstSongItem } from '@/types'

type PlayerView = 'mini' | 'simple' | 'full'

function HeaderLyricsSyncBridge({
  song,
  albumName,
  time,
  isPlaying,
}: {
  song: OstSongItem
  albumName?: string
  time: number
  isPlaying: boolean
}) {
  useHeaderLyricsSync(song, albumName, time, isPlaying)
  return null
}

export function GlobalSongPlayer() {
  const player = useGlobalSongPlayer()
  const [rawForm, setForm] = useAtom(playerFormAtom)
  const form = resolvePlayerFormId(rawForm)
  const headerLyricsEnabled = useAtomValue(headerLyricsEnabledAtom)
  const isFloatingHidden = useAtomValue(effectiveFloatingPlayerHiddenAtom)
  const headerCommand = useAtomValue(playerHeaderCommandAtom)
  const handledCommandTokenRef = useRef(headerCommand?.token ?? 0)
  const [viewState, setViewState] = useState<{
    view: PlayerView
    lastFloatingView: 'mini' | 'simple'
  }>({ view: 'simple', lastFloatingView: 'simple' })
  const [drawer, setDrawer] = useState<DrawerTab>('none')
  const showFloating = Boolean(player.selection) && viewState.view !== 'full' && !isFloatingHidden
  const drag = usePlayerDrag(showFloating, `${viewState.view}:${form}`)

  const openFullscreen = useCallback(() => {
    setViewState((prev) => ({
      view: 'full',
      lastFloatingView: prev.view === 'full' ? prev.lastFloatingView : prev.view,
    }))
  }, [])

  const exitFullscreen = useCallback(() => {
    setViewState((prev) => ({ ...prev, view: prev.lastFloatingView }))
  }, [])

  const setFloatingView = useCallback((view: 'mini' | 'simple') => {
    setViewState((prev) => ({ ...prev, view }))
  }, [])

  useEffect(() => {
    if (!headerCommand || headerCommand.token === handledCommandTokenRef.current) return
    handledCommandTokenRef.current = headerCommand.token
    if (!player.selection) return
    if (headerCommand.type === 'fullscreen') {
      openFullscreen()
    } else if (headerCommand.type === 'toggle') {
      player.toggle()
    }
  }, [headerCommand, player, openFullscreen])

  const toggleDrawer = (tab: Exclude<DrawerTab, 'none'>) =>
    setDrawer((prev) => (prev === tab ? 'none' : tab))

  return (
    <>
      <audio {...player.mediaProps} />
      {player.selection ? (
        <>
          {headerLyricsEnabled ? (
            <HeaderLyricsSyncBridge
              song={player.selection.song}
              albumName={player.selection.album?.name}
              time={player.time}
              isPlaying={player.status.isPlaying}
            />
          ) : null}
          <PlayerFullscreen
            open={viewState.view === 'full'}
            player={player}
            form={form}
            onFormChange={setForm}
            onExit={exitFullscreen}
          />
          {showFloating && viewState.view === 'mini' ? (
            form === 'liquid-glass' ? (
              <PlayerLiquidMini
                player={player}
                drag={drag}
                onExpand={() => setFloatingView('simple')}
                onFullscreen={openFullscreen}
              />
            ) : (
              <PlayerMiniBar
                player={player}
                drag={drag}
                onExpand={() => setFloatingView('simple')}
                onFullscreen={openFullscreen}
              />
            )
          ) : showFloating && viewState.view === 'simple' ? (
            form === 'liquid-glass' ? (
              <PlayerLiquidCard
                player={player}
                drag={drag}
                form={form}
                onFormChange={setForm}
                drawer={drawer}
                onToggleDrawer={toggleDrawer}
                onMini={() => setFloatingView('mini')}
                onFullscreen={openFullscreen}
              />
            ) : (
              <PlayerFloatingCard
                player={player}
                drag={drag}
                form={form}
                onFormChange={setForm}
                drawer={drawer}
                onToggleDrawer={toggleDrawer}
                onMini={() => setFloatingView('mini')}
                onFullscreen={openFullscreen}
              />
            )
          ) : null}
        </>
      ) : null}
    </>
  )
}
