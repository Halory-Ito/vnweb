import { CheckIcon, ImageIcon } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { getCgDisplayName } from '@/features/cg/lib/cg-format'
import { buildGameImagePreviewUrl } from '@/lib/game-image-preview'

import type { CgRecord } from '@/types/cg'

export function BackgroundCgOption({
  cg,
  selected,
  disabled,
  onSelect,
}: {
  cg: CgRecord
  selected: boolean
  disabled: boolean
  onSelect: (id: number) => void
}) {
  const title = getCgDisplayName(cg)
  const original = buildGameImagePreviewUrl(cg.url)
  const [src, setSrc] = useState(() => buildGameImagePreviewUrl(cg.thumbnail) || original)

  return (
    <Button
      type="button"
      variant="outline"
      aria-pressed={selected}
      className="aria-pressed:ring-primary h-auto min-w-0 flex-col gap-0 overflow-hidden p-0 aria-pressed:ring-2"
      disabled={disabled || !original}
      onClick={() => onSelect(cg.id)}
    >
      <span className="bg-muted flex aspect-video w-full items-center justify-center overflow-hidden">
        {src ? (
          <img
            src={src}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
            className="size-full object-contain"
            onError={() => setSrc(src === original ? '' : original)}
          />
        ) : (
          <ImageIcon aria-hidden="true" className="text-muted-foreground" />
        )}
      </span>
      <span className="flex w-full min-w-0 items-center gap-1.5 px-2 py-1.5 text-xs">
        <span className="min-w-0 flex-1 truncate text-left" title={title}>
          {title}
        </span>
        {selected ? <CheckIcon aria-hidden="true" /> : null}
      </span>
    </Button>
  )
}
