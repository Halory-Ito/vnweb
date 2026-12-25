'use client'

import { FolderIcon } from 'lucide-react'
import { useCallback, useState } from 'react'

import { LazyImage } from '@/components/lazy-image'

import type { CharacterPreviewItem } from '@/types/character'

type CharacterFolderCoverProps = {
  gameCover: string
  previewCharacters: CharacterPreviewItem[]
  eager?: boolean
}

export function CharacterFolderCover({
  gameCover,
  previewCharacters,
  eager = false,
}: CharacterFolderCoverProps) {
  const [failedUrls, setFailedUrls] = useState<string[]>([])

  const markFailed = useCallback((url: string) => {
    setFailedUrls((prev) => (prev.includes(url) ? prev : [...prev, url]))
  }, [])

  const validPreviews = previewCharacters
    .filter((item) => item.imageUrl.trim() && !failedUrls.includes(item.imageUrl))
    .slice(0, 3)

  const trimmedCover = gameCover.trim()
  const showGameCover =
    !validPreviews.length && Boolean(trimmedCover) && !failedUrls.includes(trimmedCover)

  return (
    <span
      aria-hidden
      className="bg-muted/55 relative flex aspect-video items-stretch justify-center gap-1 overflow-hidden rounded-md p-1.5"
    >
      {validPreviews.length ? (
        validPreviews.map((item) => (
          <span
            key={item.id}
            className="bg-muted relative aspect-3/4 min-w-0 overflow-hidden rounded-sm"
          >
            <LazyImage
              src={item.imageUrl}
              alt=""
              eager={eager}
              className="h-full w-full object-cover object-top"
              onError={() => markFailed(item.imageUrl)}
            />
          </span>
        ))
      ) : showGameCover ? (
        <span className="bg-muted relative aspect-3/4 min-w-0 overflow-hidden rounded-sm opacity-75">
          <LazyImage
            src={trimmedCover}
            alt=""
            eager={eager}
            className="h-full w-full object-cover"
            onError={() => markFailed(trimmedCover)}
          />
        </span>
      ) : (
        <FolderIcon className="text-muted-foreground size-7 self-center" />
      )}
    </span>
  )
}
