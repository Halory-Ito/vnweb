'use client'

import { CaptureShareBar } from '../components/capture-share-bar'
import { CaptureShortcuts } from '../components/capture-shortcuts'
import { CaptureStage } from '../components/capture-stage'
import { CaptureToolbar } from '../components/capture-toolbar'
import { useCaptureSettings } from '../hooks/use-capture-settings'
import { useCaptureShare } from '../hooks/use-capture-share'
import { useCaptureShortcuts } from '../hooks/use-capture-shortcuts'
import { useScreenCapture } from '../hooks/use-screen-capture'
import { useWindowCrop } from '../hooks/use-window-crop'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'

export function CaptureView() {
  const preferences = useCaptureSettings()
  const { settings } = preferences
  const capture = useScreenCapture(settings)
  const shortcuts = useCaptureShortcuts(capture.captureGame)
  const crop = useWindowCrop(capture.videoRef, capture.isCapturing, settings.title === 'hide')
  const share = useCaptureShare(
    capture.videoRef,
    capture.isCapturing,
    crop.pending ? null : crop.top,
    settings,
    preferences.bindings,
  )

  return (
    <div className="flex h-[100cqh] max-h-[100cqh] w-full flex-col gap-4 overflow-hidden p-4 pt-3 sm:p-5 sm:pt-4">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <CaptureToolbar
          shortcuts={shortcuts}
          crop={crop}
          isCapturing={capture.isCapturing || capture.waiting}
          onStart={() => void capture.startCapture()}
          preferences={preferences}
          onStop={capture.stopCapture}
        />
        <CaptureShareBar
          audio={share.audio}
          audioBusy={share.sound.isPending}
          onAudio={() => share.sound.mutate()}
          mouse={share.mouse}
          canAlign={share.canAlign}
          windowMode={share.windowMode}
          onAlign={share.toggleAlignment}
          busy={share.permission.isPending}
          onMouse={share.toggleMouse}
          sharing={share.sharing}
          urls={share.urls}
          disabled={!capture.isCapturing}
          onStart={() => void share.startShare()}
          onStop={() => void share.stopShare()}
        />
      </div>
      <Dialog
        open={share.targets.length > 0}
        onOpenChange={(open) => {
          if (!open) share.dismissTargets()
        }}
      >
        <DialogContent aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>选择捕获窗口以定位鼠标</DialogTitle>
          </DialogHeader>
          <div className="flex max-h-[60dvh] min-w-0 flex-col gap-2 overflow-y-auto">
            {share.targets.map((item) => (
              <Button
                key={item.id}
                variant="outline"
                className="h-9 shrink-0 justify-start"
                disabled={share.permission.isPending}
                onClick={() => share.selectTarget(item.id)}
              >
                <span className="truncate">{item.title}</span>
                <span className="ml-auto">{item.id.split(':')[1]}</span>
              </Button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
      <CaptureStage crop={crop} videoRef={capture.videoRef} isCapturing={capture.isCapturing}>
        <CaptureShortcuts
          screen={settings.mode === 'screen'}
          onManual={capture.pickManually}
          waiting={capture.waiting}
          shortcuts={shortcuts}
        />
      </CaptureStage>
    </div>
  )
}
