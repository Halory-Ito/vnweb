'use client'

import { useGameBackdrop } from '../hooks/use-game-backdrop'
import { useImmersivePlayer } from '../hooks/use-immersive-player'
import { usePlayerLyrics } from '../hooks/use-player-lyrics'
import { ImmersiveBackdropMask } from './immersive-backdrop-mask'
import { PlayerImmersiveControls } from './player-immersive-controls'
import { CinemaSceneFrame } from './visualizer/cinema-scene-frame'
import { VisualizerCanvas } from './visualizer/visualizer-canvas'
import { VisualizerStageRouter } from './visualizer/visualizer-stage-router'
import { cn } from '@/lib/utils'

import type { PlayerAlbum, useGlobalSongPlayer } from '../hooks/use-song-player'
import type { PlayerFormId } from '../lib/player-forms'
import type { VisualizerStageProps } from './visualizer/types'
import type { OstSongItem } from '@/types'

type PlayerImmersiveLyricsProps = {
  player: ReturnType<typeof useGlobalSongPlayer>
  song: OstSongItem
  album?: PlayerAlbum
  isIdle: boolean
  onControlsHover: (hovered: boolean) => void
  form?: PlayerFormId
}

export function PlayerImmersiveLyrics({
  player,
  song,
  album,
  isIdle,
  onControlsHover,
  form = 'classic',
}: PlayerImmersiveLyricsProps) {
  const lyrics = usePlayerLyrics(song, player.time)
  const gameBackdropUrl = useGameBackdrop(song.gameId, album?.gameBg)
  const immersive = useImmersivePlayer(
    song.id,
    lyrics.cues,
    lyrics.active,
    player.time,
    player.duration,
  )

  const stageProps: VisualizerStageProps = {
    songId: song.id,
    songName: song.name,
    album,
    cues: lyrics.cues,
    activeIndex: lyrics.active,
    audioTime: player.time,
    lineStart: immersive.lineStart,
    lineEnd: immersive.lineEnd,
    lineProgress: immersive.lineProgress,
    duration: player.duration,
    isPlaying: player.status.isPlaying,
    tracks: lyrics.tracks,
    onSeek: player.seek,
  }

  const backdropLayer =
    immersive.theme === 'backdrop' ? (
      <ImmersiveBackdropMask
        imageUrl={gameBackdropUrl}
        isPlaying={player.status.isPlaying}
        contained={immersive.cinema}
      />
    ) : (
      <VisualizerCanvas
        theme={immersive.theme}
        background={immersive.background}
        isPlaying={player.status.isPlaying}
        activeIndex={immersive.canvasActiveIndex}
        cover={album?.cover}
        contained={immersive.cinema}
      />
    )

  const stageContent = (
    <div className="relative z-10 flex w-full flex-col items-center justify-center">
      <VisualizerStageRouter
        theme={immersive.theme}
        stageProps={stageProps}
        form={form}
        loadingLyrics={lyrics.loading}
        fallbackText={lyrics.text}
      />
    </div>
  )

  return (
    <div
      className={cn(
        'relative z-10 flex flex-1 items-center justify-center overflow-hidden',
        !immersive.cinema && 'px-6 sm:px-12',
      )}
    >
      {immersive.cinema ? (
        <CinemaSceneFrame isPlaying={player.status.isPlaying}>
          {backdropLayer}
          <div className="relative z-10 flex size-full items-center justify-center p-4 sm:p-8">
            {stageContent}
          </div>
        </CinemaSceneFrame>
      ) : (
        <>
          {backdropLayer}
          {stageContent}
        </>
      )}

      <PlayerImmersiveControls
        player={player}
        lyrics={lyrics}
        immersive={immersive}
        songId={song.id}
        album={album}
        form={form}
        isIdle={isIdle}
        onControlsHover={onControlsHover}
      />
    </div>
  )
}
