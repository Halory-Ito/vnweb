'use client'

import { CircleCheckIcon, CircleDashedIcon, Clock3Icon, Loader2Icon } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

import type { ScanStatusTone } from '../lib/scan-helpers'

const STATUS_STYLE_MAP: Record<
  ScanStatusTone,
  {
    icon: typeof CircleCheckIcon
    badgeClass: string
    iconClass?: string
  }
> = {
  done: {
    icon: CircleCheckIcon,
    badgeClass: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  },
  running: {
    icon: Loader2Icon,
    badgeClass: 'border-sky-500/30 bg-sky-500/15 text-sky-600 dark:text-sky-400',
    iconClass: 'animate-spin',
  },
  partial: {
    icon: Clock3Icon,
    badgeClass: 'border-amber-500/30 bg-amber-500/15 text-amber-600 dark:text-amber-400',
  },
  idle: {
    icon: CircleDashedIcon,
    badgeClass: 'border-border/70 bg-muted/60 text-muted-foreground',
  },
}

type ScanStatusBadgeProps = {
  tone: ScanStatusTone
  label: string
  size?: 'sm' | 'md'
  className?: string
}

export function ScanStatusBadge({ tone, label, size = 'sm', className }: ScanStatusBadgeProps) {
  const config = STATUS_STYLE_MAP[tone]
  const Icon = config.icon

  return (
    <Badge
      variant="outline"
      className={cn(
        'gap-1.5 font-medium',
        size === 'md'
          ? 'px-3 py-1 text-sm [&>svg]:size-3.5'
          : 'px-2.5 py-0.5 text-xs [&>svg]:size-3',
        config.badgeClass,
        className,
      )}
    >
      <Icon aria-hidden="true" className={config.iconClass} />
      <span>{label}</span>
    </Badge>
  )
}
