'use client'

import { useState } from 'react'

import { useSpoilerProtection } from '@/hooks/use-app-settings'
import { cn } from '@/lib/utils'

import type { ReactNode } from 'react'

type SpoilerTextProps = {
  children: ReactNode
  className?: string
  enabled?: boolean
}

export function SpoilerText({ children, className, enabled = true }: SpoilerTextProps) {
  const spoilerProtection = useSpoilerProtection()
  const [revealed, setRevealed] = useState(false)

  const active = enabled && spoilerProtection
  const blurred = active && !revealed

  if (!active) {
    return <div className={className}>{children}</div>
  }

  return (
    <div
      role="button"
      tabIndex={0}
      aria-expanded={revealed}
      onClick={() => setRevealed((prev) => !prev)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          setRevealed((prev) => !prev)
        }
      }}
      className={cn(
        'focus-visible:ring-ring cursor-pointer rounded-sm transition-[filter] duration-200 outline-none focus-visible:ring-2',
        blurred && 'blur-[5px] select-none',
        className,
      )}
    >
      {children}
    </div>
  )
}
