'use client'

import type { useWindowCrop } from '../hooks/use-window-crop'
import type { RefObject } from 'react'

export function CaptureStage({
  children,
  crop,
  videoRef,
  isCapturing,
}: {
  children: React.ReactNode
  crop: ReturnType<typeof useWindowCrop>
  videoRef: RefObject<HTMLVideoElement | null>
  isCapturing: boolean
}) {
  const ratio = crop.top && crop.source ? crop.source.width / (crop.source.height - crop.top) : 0
  return (
    <div className="bg-muted/30 [container-type:size] flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-xl border">
      <div
        className={ratio ? 'relative overflow-hidden' : 'contents'}
        style={
          ratio ? { width: 'min(100cqw, ' + ratio * 100 + 'cqh)', aspectRatio: ratio } : undefined
        }
      >
        <video
          ref={videoRef}
          className={
            ratio
              ? 'absolute bottom-0 left-0 w-full max-w-none'
              : isCapturing
                ? 'max-h-full max-w-full object-contain'
                : 'hidden'
          }
          muted
          playsInline
          autoPlay
        />
      </div>
      {!isCapturing && children}
    </div>
  )
}
