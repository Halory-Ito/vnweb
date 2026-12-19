'use client'

import { AnimatePresence, motion, useReducedMotion } from 'motion/react'

import { Skeleton } from './skeleton'

type Props = {
  loading: boolean
  className: string
  label: string
}

export function SkeletonFade({ loading, className, label }: Props) {
  const reduced = useReducedMotion()
  const transition = { duration: reduced ? 0 : 0.18, ease: 'easeInOut' as const }
  return (
    <AnimatePresence mode="popLayout">
      {loading && (
        <motion.div
          key="placeholder"
          role="status"
          aria-label={label}
          className="pointer-events-none"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { ...transition, delay: reduced ? 0 : 0.16 } }}
          exit={{ opacity: 0, transition }}
        >
          <Skeleton data-transition="fade" className={className} />
        </motion.div>
      )}
    </AnimatePresence>
  )
}
