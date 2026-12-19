'use client'

import { AnimatePresence, motion, useReducedMotion, useSpring } from 'motion/react'
import Image from 'next/image'

import type { MotionValue } from 'motion/react'

export type PreviewEntry = {
  src: string
  title: string
  label: string
  brand: string
}

const easeOut = [0.23, 1, 0.32, 1] as const
const posSpring = { stiffness: 320, damping: 32, mass: 0.55 }

export default function AwardPreview({
  item,
  x,
  y,
}: {
  item: PreviewEntry | null
  x: MotionValue<number>
  y: MotionValue<number>
}) {
  const reduced = useReducedMotion()
  const smoothX = useSpring(x, posSpring)
  const smoothY = useSpring(y, posSpring)

  return (
    <AnimatePresence>
      {item && item.src && (
        <motion.div
          aria-hidden="true"
          initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
          transition={{ duration: 0.18, ease: easeOut }}
          style={{ x: smoothX, y: smoothY }}
          className="award-preview-card pointer-events-none fixed top-0 left-0 z-50 hidden w-72 overflow-hidden p-1.5 min-[960px]:block"
        >
          <div className="relative aspect-video w-full overflow-hidden rounded-[calc(var(--radius-lg)-4px)] bg-[#0b0f26]">
            <Image
              key={item.src}
              src={item.src}
              alt=""
              fill
              unoptimized
              className="object-cover object-[center_30%]"
            />
            <div className="absolute inset-0 bg-linear-to-t from-[#070a1ee6] via-transparent to-transparent" />
            <span className="absolute top-2 left-2 rounded-full bg-[#090d24cc] px-2 py-0.5 text-xs tracking-wide text-[#ffe29e] backdrop-blur-sm">
              {item.label}
            </span>
          </div>
          <div className="px-2 pt-2 pb-1">
            <p className="line-clamp-1 text-sm font-medium text-[#fff5e2]">{item.title}</p>
            <p className="line-clamp-1 text-xs text-[#e8dcc8]/70">{item.brand}</p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
