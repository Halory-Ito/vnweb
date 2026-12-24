'use client'

import { MonitorIcon } from 'lucide-react'
import { useSearchParams } from 'next/navigation'
import { useEffect, useEffectEvent, useRef, useState } from 'react'

import { captureStreamUrl } from '../capture-api'
import { CaptureLiveToolbar } from '../components/capture-live-toolbar'
import { useCaptureAudio } from '../hooks/use-capture-audio'
import { useCaptureGestures } from '../hooks/use-capture-gestures'
import { useCaptureLiveScreen } from '../hooks/use-capture-live-screen'
import { useCapturePointer } from '../hooks/use-capture-pointer'
import { useImageViewer, useKeyedImageViewerView } from '@/hooks/use-image-viewer'
import { cn } from '@/lib/utils'

export function CaptureLiveView() {
  const token = useSearchParams().get('token')?.trim() || ''
  const [failed, setFailed] = useState(!token)
  const screen = useCaptureLiveScreen()
  const viewState = useKeyedImageViewerView(token)
  const viewer = useImageViewer(viewState, false, screen.fullscreen)
  const streamRef = useRef<HTMLImageElement>(null)
  const pointer = useCapturePointer(token, streamRef, viewer.rotation)
  const gestures = useCaptureGestures(viewer, pointer)
  const measure = useEffectEvent(() => {
    const img = streamRef.current
    if (
      img?.naturalWidth &&
      img.naturalHeight &&
      (img.naturalWidth !== viewer.image?.width || img.naturalHeight !== viewer.image?.height)
    )
      viewer.measureImage(img)
  })
  // A multipart stream may display frames before firing the image load event.
  useEffect(() => {
    if (!token || failed) return
    const timer = window.setInterval(measure, viewer.ready ? 1000 : 100)
    return () => window.clearInterval(timer)
  }, [token, failed, viewer.ready])

  useEffect(() => {
    setFailed(!token)
  }, [token])

  const showStream = Boolean(token) && !failed && !viewer.loadError

  const sound = useCaptureAudio(showStream ? token : '')
  return (
    <div
      ref={screen.rootRef}
      className={cn(
        'flex w-full flex-col overflow-hidden',
        screen.fullscreen
          ? 'fixed inset-0 z-[9999] h-dvh bg-black'
          : 'bg-background h-[100cqh] gap-3 p-4 pt-3 sm:p-5 sm:pt-4',
      )}
    >
      {(showStream || screen.fullscreen) && (
        <CaptureLiveToolbar
          token={token}
          sound={sound}
          mouse={pointer.enabled}
          onMouse={pointer.toggle}
          fullscreen={screen.fullscreen}
          onToggleFullscreen={() => {
            viewer.reset()
            void screen.toggleFullscreen()
          }}
        />
      )}
      <div
        ref={viewer.viewportRef}
        className={cn(
          'relative grid min-h-0 flex-1 place-items-center overflow-hidden select-none',
          !screen.fullscreen && 'bg-muted/20 rounded-xl border',
          'touch-none [-webkit-touch-callout:none]',
          pointer.enabled && 'cursor-crosshair',
          !pointer.enabled &&
            viewer.canPan &&
            (viewer.isDragging ? 'cursor-grabbing' : 'cursor-grab'),
        )}
        {...gestures}
      >
        {showStream ? (
          <img
            ref={streamRef}
            src={captureStreamUrl(token)}
            alt="局域网捕获画面"
            draggable={false}
            onLoad={viewer.handleLoad}
            onError={() => {
              viewer.handleLoadError()
              setFailed(true)
            }}
            style={
              viewer.image
                ? {
                    width: viewer.image.width * viewer.scale,
                    height: viewer.image.height * viewer.scale,
                    transform: `translate3d(${viewer.offset.x}px, ${viewer.offset.y}px, 0) scale(${viewer.zoom}) rotate(${viewer.rotation}deg)`,
                  }
                : undefined
            }
            className={cn(
              'pointer-events-none',
              viewer.image
                ? 'absolute max-w-none'
                : screen.fullscreen
                  ? 'absolute size-full object-cover'
                  : 'max-h-full max-w-full object-contain',
            )}
          />
        ) : (
          <div className="text-muted-foreground flex flex-col items-center gap-2 text-center">
            <MonitorIcon className="size-8" />
            <p className="text-sm">当前没有可观看的共享画面</p>
          </div>
        )}
      </div>
    </div>
  )
}
