import { atom } from 'jotai'
import { atomWithStorage } from 'jotai/utils'

import { headerHiddenAtom } from '@/hooks/use-layout-visibility'

import type { LyricTrackKey, LrcCue } from './parse-lrc'

export type HeaderLyricSnapshot = {
  songId: number
  songName: string
  albumName?: string
  isPlaying: boolean
  hasSyncedLyrics: boolean
  cueKey: string
  primary: string
  secondary?: string
}

export type PlayerHeaderCommand = {
  type: 'fullscreen' | 'toggle'
  token: number
}

export const headerLyricsEnabledAtom = atomWithStorage<boolean>('ost-player-header-lyrics', true)

export const floatingPlayerHiddenAtom = atomWithStorage<boolean>(
  'ost-player-floating-hidden',
  false,
)

/** 仅在开启顶栏歌词且顶栏未隐藏时允许隐藏悬浮播放器，避免播放失控 */
export const effectiveFloatingPlayerHiddenAtom = atom(
  (get) => get(headerLyricsEnabledAtom) && !get(headerHiddenAtom) && get(floatingPlayerHiddenAtom),
)

export const headerLyricSnapshotAtom = atom<HeaderLyricSnapshot | null>(null)

/** 仅在 Header 是否展示歌词区域切换时变化，避免顶栏布局随歌词行切换重渲染 */
export const headerLyricsVisibleAtom = atom(
  (get) => get(headerLyricsEnabledAtom) && get(headerLyricSnapshotAtom) !== null,
)

export const playerHeaderCommandAtom = atom<PlayerHeaderCommand | null>(null)

export function resolveHeaderLyricLines(
  cue: LrcCue,
  tracks: Record<LyricTrackKey, boolean>,
): { primary: string; secondary?: string } {
  const hasRomaji = tracks.romaji && Boolean(cue.romaji)
  const hasTranslation = tracks.translation && Boolean(cue.translation)
  const showOriginal = tracks.original || (!hasRomaji && !hasTranslation)

  if (showOriginal) {
    return {
      primary: cue.original,
      secondary: hasTranslation ? cue.translation : hasRomaji ? cue.romaji : undefined,
    }
  }

  if (hasTranslation && cue.translation) {
    return {
      primary: cue.translation,
      secondary: hasRomaji ? cue.romaji : undefined,
    }
  }

  if (hasRomaji && cue.romaji) {
    return { primary: cue.romaji }
  }

  return { primary: cue.original }
}
