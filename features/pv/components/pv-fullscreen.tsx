import { FullscreenContext, usePvFullscreen } from '../hooks/use-pv-fullscreen'

import type { ReactNode } from 'react'

export function PvFullscreen({ children }: { children: ReactNode }) {
  const { root, toggle, message, screen } = usePvFullscreen()
  return (
    <FullscreenContext.Provider value={screen}>
      <div
        ref={root}
        className="fullscreen:bg-black relative grid size-full min-h-0 min-w-0"
        onDoubleClickCapture={(event) => {
          if (screen.supported && event.target instanceof HTMLVideoElement) {
            event.preventDefault()
            void toggle()
          }
        }}
      >
        {children}
        {screen.container && message && (
          <div
            role="status"
            className="pointer-events-none absolute inset-x-0 top-14 z-10 mx-auto w-fit rounded-md bg-black/75 px-3 py-2 text-sm text-white"
          >
            {message}
          </div>
        )}
      </div>
    </FullscreenContext.Provider>
  )
}
