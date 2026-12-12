'use client'

import { AnimatePresence, motion, useIsPresent, useReducedMotion } from 'motion/react'

import { cn } from '@/lib/utils'

import type { ReactNode } from 'react'

type Props = {
  loading: boolean
  children: ReactNode
  /** The mounted grid or list already handles its own entrance. */
  hasEntrance?: boolean
  className?: string
}

export function SkeletonTransition({ loading, children, hasEntrance, className }: Props) {
  const reduced = useReducedMotion()
  return (
    <div className={cn('relative min-w-0', className)} aria-busy={loading}>
      <AnimatePresence initial={false}>
        {loading ? (
          <Placeholder key="skeleton" reduced={Boolean(reduced)}>
            {children}
          </Placeholder>
        ) : (
          <motion.div
            key="content"
            initial={hasEntrance || reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: reduced ? 0 : 0.18, ease: 'easeOut' }}
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function Placeholder({ children, reduced }: { children: ReactNode; reduced: boolean }) {
  const present = useIsPresent()
  return (
    <motion.div
      inert={!present}
      className={present ? undefined : 'pointer-events-none absolute inset-0 z-10 overflow-clip'}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduced ? 0 : 0.15, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  )
}
