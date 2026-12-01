'use client'

import { FolderIcon } from 'lucide-react'
import { useCallback, useState } from 'react'

import { buildGameImagePreviewUrl } from '@/lib/game-image-preview'

import type { CgPreviewItem } from '@/types/cg'

type CgFolderCoverProps = {
  gameCover: string
  previewCgs: CgPreviewItem[]
}

export function CgFolderCover({ gameCover, previewCgs }: CgFolderCoverProps) {
  const [failedUrls, setFailedUrls] = useState<string[]>([])

  const markFailed = useCallback((url: string) => {
    setFailedUrls((prev) => (prev.includes(url) ? prev : [...prev, url]))
  }, [])

  const validPreviews = previewCgs
    .map((item) => ({
      ...item,
      src: buildGameImagePreviewUrl((item.thumbnail || item.url).trim()),
    }))
    .filter((item) => item.src && !failedUrls.includes(item.src))
    .slice(0, 3)

  const trimmedCover = buildGameImagePreviewUrl(gameCover.trim())
  const showGameCover =
    !validPreviews.length && Boolean(trimmedCover) && !failedUrls.includes(trimmedCover)

  return (
    <span
      aria-hidden
      className="bg-muted/55 relative flex aspect-video items-stretch justify-center gap-1 overflow-hidden rounded-md p-1.5"
    >
      {validPreviews.length === 1 ? (
        <span className="bg-muted relative h-full w-full overflow-hidden rounded-sm">
          <img
            src={validPreviews[0].src}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
            onError={() => markFailed(validPreviews[0].src)}
          />
        </span>
      ) : validPreviews.length === 2 ? (
        validPreviews.map((item) => (
          <span key={item.id} className="bg-muted relative flex-1 overflow-hidden rounded-sm">
            <img
              src={item.src}
              alt=""
              loading="lazy"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
              onError={() => markFailed(item.src)}
            />
          </span>
        ))
      ) : validPreviews.length >= 3 ? (
        <>
          <span className="bg-muted relative w-2/3 overflow-hidden rounded-sm">
            <img
              src={validPreviews[0].src}
              alt=""
              loading="lazy"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
              onError={() => markFailed(validPreviews[0].src)}
            />
          </span>
          <span className="flex w-1/3 flex-col gap-1">
            {validPreviews.slice(1, 3).map((item) => (
              <span key={item.id} className="bg-muted relative flex-1 overflow-hidden rounded-sm">
                <img
                  src={item.src}
                  alt=""
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                  onError={() => markFailed(item.src)}
                />
              </span>
            ))}
          </span>
        </>
      ) : showGameCover ? (
        <span className="bg-muted relative aspect-3/4 min-w-0 overflow-hidden rounded-sm opacity-75">
          <img
            src={trimmedCover}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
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
