'use client'

import { Music2 } from 'lucide-react'
import { useState } from 'react'

import type { PlatformVisibilityKey } from '@/lib/settings/platform-visibility'

export function PlatformIcon({ platform }: { platform: PlatformVisibilityKey }) {
  const [failed, setFailed] = useState(false)
  if (platform === 'meting') return <Music2 aria-hidden="true" className="size-4 shrink-0" />
  if (failed)
    return (
      <span
        aria-hidden="true"
        className="bg-muted flex size-4 shrink-0 items-center justify-center rounded-xs text-xs"
      >
        {platform[0].toUpperCase()}
      </span>
    )
  const extension = ['steam', 'bangumi', 'vndb', 'ymgal'].includes(platform) ? 'ico' : 'png'
  return (
    <img
      alt=""
      src={`/logos/${platform}.${extension}`}
      className="size-4 shrink-0 rounded-xs object-contain"
      onError={() => setFailed(true)}
    />
  )
}
