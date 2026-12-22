'use client'

import { useAtom } from 'jotai'
import { useEffect, useRef } from 'react'

import {
  getImmersiveTheme,
  immersiveBackgroundAtom,
  immersiveCinemaAtom,
  immersiveRandomPerSongAtom,
  immersiveThemeAtom,
  pickRandomImmersiveTheme,
  resolveImmersiveBackgroundId,
  resolveImmersiveThemeId,
} from '../lib/immersive-themes'

import type { LrcCue } from '../lib/parse-lrc'

export function useImmersivePlayer(
  songId: number,
  cues: LrcCue[],
  activeIndex: number,
  time: number,
  duration: number,
) {
  const [rawTheme, setTheme] = useAtom(immersiveThemeAtom)
  const [rawBackground, setBackground] = useAtom(immersiveBackgroundAtom)
  const [cinema, setCinema] = useAtom(immersiveCinemaAtom)
  const [randomPerSong, setRandomPerSong] = useAtom(immersiveRandomPerSongAtom)

  const theme = resolveImmersiveThemeId(rawTheme)
  const background = resolveImmersiveBackgroundId(rawBackground)
  const themeMeta = getImmersiveTheme(theme)

  const prevSongIdRef = useRef<number | null>(null)
  const themeRef = useRef(theme)
  themeRef.current = theme

  useEffect(() => {
    if (prevSongIdRef.current !== null && prevSongIdRef.current !== songId && randomPerSong) {
      setTheme(pickRandomImmersiveTheme(themeRef.current))
    }
    prevSongIdRef.current = songId
  }, [songId, randomPerSong, setTheme])

  const activeCue = activeIndex >= 0 ? cues[activeIndex] : cues[0]
  const nextCue = activeIndex >= 0 ? cues[activeIndex + 1] : cues[1]
  const lineStart = activeCue?.time ?? 0
  const lineEnd = nextCue?.time ?? (duration > lineStart ? duration : lineStart + 4)
  const lineProgress =
    activeIndex >= 0 && lineEnd > lineStart ? (time - lineStart) / (lineEnd - lineStart) : 0

  const canvasActiveIndex =
    background === 'auto' && (theme === 'hanabi' || theme === 'pendolo') ? activeIndex : 0

  return {
    theme,
    setTheme,
    themeMeta,
    background,
    setBackground,
    cinema,
    setCinema,
    randomPerSong,
    setRandomPerSong,
    lineStart,
    lineEnd,
    lineProgress,
    canvasActiveIndex,
  }
}
