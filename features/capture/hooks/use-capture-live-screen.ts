'use client'

import { useEffect, useRef, useState } from 'react'

export function useCaptureLiveScreen() {
  const rootRef = useRef<HTMLDivElement>(null)
  const [fullscreen, setFullscreen] = useState(false)

  useEffect(() => {
    const sync = () => setFullscreen(document.fullscreenElement === rootRef.current)
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !document.fullscreenElement) setFullscreen(false)
    }
    document.addEventListener('fullscreenchange', sync)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('fullscreenchange', sync)
      document.removeEventListener('keydown', escape)
    }
  }, [])

  async function toggleFullscreen() {
    const root = rootRef.current
    if (!root) return
    if (fullscreen) {
      if (document.fullscreenElement === root) {
        try {
          await document.exitFullscreen()
        } catch {
          return
        }
      }
      setFullscreen(false)
      return
    }
    setFullscreen(true)
    if (document.fullscreenEnabled && root.requestFullscreen) {
      // Keep the edge-to-edge layout if the browser denies native fullscreen.
      await root.requestFullscreen().catch(() => {})
    }
  }

  return { rootRef, fullscreen, toggleFullscreen }
}
