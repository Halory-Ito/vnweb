import { useSyncExternalStore } from 'react'

const COVER_HOVER_QUERY =
  '(width >= 768px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)'

function subscribe(onChange: () => void) {
  const media = window.matchMedia(COVER_HOVER_QUERY)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

function getSnapshot() {
  return window.matchMedia(COVER_HOVER_QUERY).matches
}

function getServerSnapshot() {
  return false
}

export function useGameCoverHover() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
