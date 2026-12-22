'use client'

import { AnimatePresence, motion } from 'motion/react'
import { memo, useRef } from 'react'

import { useVisualizerCanvasLoop } from '../../hooks/use-visualizer-canvas-loop'
import {
  getImmersiveTheme,
  type ImmersiveBackgroundId,
  type ImmersiveThemeId,
} from '../../lib/immersive-themes'

type VisualizerCanvasProps = {
  theme: ImmersiveThemeId
  background: ImmersiveBackgroundId
  isPlaying: boolean
  activeIndex: number
  cover?: string
  contained?: boolean
}

function ActiveVisualizerCanvas({
  canvasKey,
  theme,
  background,
  isPlaying,
  activeIndex,
  posClass,
}: Omit<VisualizerCanvasProps, 'cover' | 'contained'> & {
  canvasKey: string
  posClass: string
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  useVisualizerCanvasLoop(canvasRef, canvasKey, theme, background, isPlaying, activeIndex)
  return <canvas ref={canvasRef} aria-hidden="true" className={`${posClass} size-full`} />
}

export const VisualizerCanvas = memo(function VisualizerCanvas({
  theme,
  background,
  isPlaying,
  activeIndex,
  cover,
  contained = false,
}: VisualizerCanvasProps) {
  const themeMeta = getImmersiveTheme(theme)
  const showMonetCoverDrift = !themeMeta.selfBackground && background === 'monet-bg'
  const skipCanvas = Boolean(themeMeta.noCanvas) || showMonetCoverDrift
  const posClass = contained
    ? 'pointer-events-none absolute inset-0 z-0'
    : 'pointer-events-none fixed inset-0 z-0'
  const layerKey = showMonetCoverDrift
    ? `monet-bg-${cover ?? ''}`
    : skipCanvas
      ? 'none'
      : themeMeta.selfBackground || background === 'auto'
        ? `theme-${theme}`
        : `bg-${background}`

  return (
    <AnimatePresence initial={false}>
      {showMonetCoverDrift ? (
        <motion.div
          key={layerKey}
          aria-hidden="true"
          initial={{ opacity: 0, filter: 'blur(8px)', scale: 1.02 }}
          animate={{ opacity: 1, filter: 'blur(0px)', scale: 1 }}
          exit={{ opacity: 0, filter: 'blur(8px)', scale: 1.02 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className={`${posClass} overflow-hidden`}
        >
          {cover ? (
            <img
              src={cover}
              alt=""
              style={{ animationPlayState: isPlaying ? 'running' : 'paused' }}
              className="ost-backdrop-kenburns size-full scale-110 object-cover opacity-55 blur-xl saturate-150 dark:opacity-45"
            />
          ) : null}
          <div className="bg-background/35 absolute inset-0" />
        </motion.div>
      ) : !skipCanvas ? (
        <motion.div
          key={layerKey}
          aria-hidden="true"
          initial={{ opacity: 0, filter: 'blur(6px)', scale: 1.02 }}
          animate={{ opacity: 1, filter: 'blur(0px)', scale: 1 }}
          exit={{ opacity: 0, filter: 'blur(6px)', scale: 1.02 }}
          transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
          className={`${posClass} overflow-hidden`}
        >
          <ActiveVisualizerCanvas
            canvasKey={layerKey}
            theme={theme}
            background={background}
            isPlaying={isPlaying}
            activeIndex={activeIndex}
            posClass="pointer-events-none absolute inset-0"
          />
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
})
