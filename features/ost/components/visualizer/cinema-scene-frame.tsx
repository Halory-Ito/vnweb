'use client'

import type { ReactNode } from 'react'

type CinemaSceneFrameProps = {
  isPlaying: boolean
  children: ReactNode
}

const SEAT_ROWS = [
  { count: 14, height: 'h-7 sm:h-9', opacity: 'opacity-45', gap: 'gap-2.5 sm:gap-3.5' },
  { count: 11, height: 'h-10 sm:h-12', opacity: 'opacity-80', gap: 'gap-3 sm:gap-4' },
] as const

export function CinemaSceneFrame({ isPlaying, children }: CinemaSceneFrameProps) {
  return (
    <div className="relative flex size-full flex-1 flex-col items-center justify-center overflow-hidden bg-[#06070b] px-4 pt-3 pb-6 sm:px-10 sm:pt-4">
      {/* 影厅顶棚放映机光束 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-[radial-gradient(ellipse_62%_42%_at_50%_0%,rgba(226,232,240,0.12),transparent_72%)]"
      />

      {/* 宽银幕容器 */}
      <div className="relative z-10 flex aspect-[16/9] max-h-[68vh] w-full max-w-5xl items-center justify-center overflow-hidden rounded-xl border border-white/15 bg-black shadow-[0_0_90px_rgba(148,163,184,0.2),0_28px_70px_-14px_rgba(0,0,0,0.9)]">
        {children}

        {/* 银幕四角暗角与微弱胶片放映光晕 */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_58%,rgba(0,0,0,0.52)_100%)]"
        />
        {isPlaying ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/[0.03] via-transparent to-black/25"
          />
        ) : null}
      </div>

      {/* 银幕底部漫反射光带 */}
      <div
        aria-hidden="true"
        className="pointer-events-none mt-2 h-5 w-4/5 max-w-4xl rounded-full bg-sky-200/10 blur-2xl"
      />

      {/* 前排观影席剪影 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-0 flex flex-col items-center gap-1.5 pb-1"
      >
        {SEAT_ROWS.map((row, rowIdx) => (
          <div key={rowIdx} className={`flex items-end justify-center ${row.gap} ${row.opacity}`}>
            {Array.from({ length: row.count }, (_, idx) => (
              <span
                key={idx}
                className={`block w-8 rounded-t-xl border-t border-white/10 bg-[#12141c] sm:w-12 ${row.height}`}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
