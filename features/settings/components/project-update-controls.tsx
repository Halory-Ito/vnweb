'use client'

import { CheckIcon, DownloadIcon, RefreshCwIcon, RotateCwIcon } from 'lucide-react'

import { useProjectUpdate } from '../hooks/use-project-update'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { cn } from '@/lib/utils'

const RING_SIZE = 18
const RING_STROKE = 2.2
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS

function CircularDownloadRing({ percent, determinate }: { percent: number; determinate: boolean }) {
  const clamped = Math.max(0, Math.min(100, percent))
  const offset = determinate ? RING_CIRCUMFERENCE * (1 - clamped / 100) : RING_CIRCUMFERENCE * 0.72

  return (
    <svg
      width={RING_SIZE}
      height={RING_SIZE}
      viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
      aria-hidden="true"
      className={cn('-rotate-90', !determinate && 'animate-spin')}
    >
      <circle
        cx={RING_SIZE / 2}
        cy={RING_SIZE / 2}
        r={RING_RADIUS}
        fill="none"
        stroke="currentColor"
        strokeWidth={RING_STROKE}
        className="opacity-20"
      />
      <circle
        cx={RING_SIZE / 2}
        cy={RING_SIZE / 2}
        r={RING_RADIUS}
        fill="none"
        stroke="currentColor"
        strokeWidth={RING_STROKE}
        strokeLinecap="round"
        strokeDasharray={RING_CIRCUMFERENCE}
        strokeDashoffset={offset}
        className="transition-[stroke-dashoffset] duration-300 ease-out"
      />
    </svg>
  )
}

export function ProjectUpdateControls() {
  const { phase, percent, hasTotal, onAction } = useProjectUpdate()

  if (phase === 'downloading') {
    return (
      <Button
        type="button"
        variant="outline"
        size="icon-sm"
        disabled
        role="progressbar"
        aria-label="正在下载最新版本"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={hasTotal ? percent : undefined}
        className="size-8 rounded-full disabled:opacity-100"
      >
        <CircularDownloadRing percent={percent} determinate={hasTotal} />
      </Button>
    )
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={phase === 'checking' || phase === 'installing'}
      onClick={onAction}
    >
      {phase === 'checking' || phase === 'installing' ? (
        <Spinner data-icon="inline-start" aria-hidden="true" />
      ) : phase === 'current' ? (
        <CheckIcon data-icon="inline-start" aria-hidden="true" />
      ) : phase === 'available' ? (
        <DownloadIcon data-icon="inline-start" aria-hidden="true" />
      ) : phase === 'ready' ? (
        <RotateCwIcon data-icon="inline-start" aria-hidden="true" />
      ) : (
        <RefreshCwIcon data-icon="inline-start" aria-hidden="true" />
      )}
      {phase === 'current'
        ? '当前已经最新版本'
        : phase === 'available'
          ? '下载最新版本'
          : phase === 'ready' || phase === 'installing'
            ? '安装'
            : '检查更新'}
    </Button>
  )
}
