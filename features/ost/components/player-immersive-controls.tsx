'use client'

import { ImmersiveThemePicker } from './immersive-theme-picker'
import { LiquidGlassSurface } from './liquid-glass-surface'
import { PlayerImmersiveQueuePopover } from './player-immersive-queue-popover'
import { PlayerLyricTrackToggles } from './player-lyric-track-toggles'
import { PlayerModeButton } from './player-mode-button'
import { PlayerProgress } from './player-progress'
import { PlayerTransport } from './player-transport'
import { cn } from '@/lib/utils'

import type { useImmersivePlayer } from '../hooks/use-immersive-player'
import type { usePlayerLyrics } from '../hooks/use-player-lyrics'
import type { PlayerAlbum, useGlobalSongPlayer } from '../hooks/use-song-player'
import type { PlayerFormId } from '../lib/player-forms'

type PlayerImmersiveControlsProps = {
  player: ReturnType<typeof useGlobalSongPlayer>
  lyrics: ReturnType<typeof usePlayerLyrics>
  immersive: ReturnType<typeof useImmersivePlayer>
  songId: number
  album?: PlayerAlbum
  form: PlayerFormId
  isIdle: boolean
  onControlsHover: (hovered: boolean) => void
}

export function PlayerImmersiveControls({
  player,
  lyrics,
  immersive,
  songId,
  album,
  form,
  isIdle,
  onControlsHover,
}: PlayerImmersiveControlsProps) {
  const isLiquid = form === 'liquid-glass'

  const controlsBody = (
    <>
      <PlayerProgress
        form={form}
        time={player.time}
        duration={player.duration}
        onSeek={player.seek}
      />
      <div className="mt-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <ImmersiveThemePicker
            theme={immersive.theme}
            background={immersive.background}
            cinema={immersive.cinema}
            randomPerSong={immersive.randomPerSong}
            onChange={immersive.setTheme}
            onBackgroundChange={immersive.setBackground}
            onCinemaChange={immersive.setCinema}
            onRandomPerSongChange={immersive.setRandomPerSong}
            onOpenChange={onControlsHover}
          />
          <PlayerModeButton form={form} mode={player.mode} onChange={player.setMode} />
        </div>
        <PlayerTransport
          form={form}
          isPlaying={player.status.isPlaying}
          isBuffering={player.status.isBuffering}
          onToggle={player.toggle}
          onPrev={() => player.move(-1)}
          onNext={() => player.move(1)}
        />
        <div className="flex items-center gap-1">
          {lyrics.cues.length > 0 ? (
            <PlayerLyricTrackToggles
              tracks={lyrics.tracks}
              hasTranslation={lyrics.hasTranslation}
              hasRomaji={lyrics.hasRomaji}
              onToggle={lyrics.toggleTrack}
            />
          ) : null}
          <PlayerImmersiveQueuePopover
            items={player.selection?.items ?? []}
            currentSongId={songId}
            isPlaying={player.status.isPlaying}
            form={form}
            onSelect={player.selectSong}
            onOpenChange={onControlsHover}
          />
        </div>
      </div>
    </>
  )

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-5 z-30 flex justify-center px-4 sm:bottom-8">
      <div
        onMouseEnter={() => onControlsHover(true)}
        onMouseLeave={() => onControlsHover(false)}
        className={cn(
          'w-[min(92vw,36rem)] transition-all duration-500',
          !isLiquid && 'bg-background/70 rounded-2xl border px-4 py-3 shadow-xl backdrop-blur-2xl',
          isIdle
            ? 'pointer-events-none translate-y-3 opacity-0'
            : 'pointer-events-auto translate-y-0 opacity-100',
        )}
      >
        {isLiquid ? (
          <LiquidGlassSurface
            cover={album?.cover}
            isPlaying={player.status.isPlaying}
            className="rounded-[26px] px-4 py-3"
          >
            {controlsBody}
          </LiquidGlassSurface>
        ) : (
          controlsBody
        )}
      </div>
    </div>
  )
}
