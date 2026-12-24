'use client'

import { Volume2, VolumeX, MousePointer2, Check, Copy, RadioIcon } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { copyTextWithFallback } from '@/features/settings/lib/copy-text'

export function CaptureShareBar({
  audio,
  audioBusy,
  onAudio,
  canAlign,
  windowMode,
  onAlign,
  mouse,
  busy,
  onMouse,
  sharing,
  urls,
  disabled,
  onStart,
  onStop,
}: {
  audio: boolean
  audioBusy: boolean
  onAudio: () => void
  canAlign: boolean
  windowMode: boolean
  onAlign: () => void
  mouse: boolean
  busy: boolean
  onMouse: () => void
  sharing: boolean
  urls: string[]
  disabled: boolean
  onStart: () => void
  onStop: () => void
}) {
  const [copiedUrl, setCopiedUrl] = useState('')

  const copyUrl = async (url: string) => {
    try {
      await copyTextWithFallback(url)
      setCopiedUrl(url)
      toast.success('已复制局域网共享地址')
    } catch {
      toast.error('复制失败')
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {sharing ? (
          <Button type="button" variant="outline" onClick={onStop}>
            <RadioIcon />
            停止共享
          </Button>
        ) : (
          <Button type="button" variant="outline" disabled={disabled} onClick={onStart}>
            <RadioIcon />
            局域网共享
          </Button>
        )}
        {sharing && (
          <Button
            type="button"
            className="h-9"
            variant={audio ? 'default' : 'outline'}
            aria-pressed={audio}
            onClick={onAudio}
            disabled={audioBusy}
          >
            {audio ? <Volume2 /> : <VolumeX />}
            {audio ? '停止共享系统声音' : '共享系统声音'}
          </Button>
        )}
        {sharing && (
          <Button
            className="h-9"
            variant={mouse ? 'destructive' : 'outline'}
            disabled={busy}
            onClick={onMouse}
          >
            <MousePointer2 />
            {mouse ? '禁止鼠标控制' : '允许鼠标控制'}
          </Button>
        )}
        {sharing && mouse && canAlign && (
          <Button type="button" className="h-9" variant="outline" disabled={busy} onClick={onAlign}>
            {windowMode ? '按桌面定位' : '按窗口定位'}
          </Button>
        )}
      </div>
      {sharing && urls.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {urls.map((url) => (
            <Button
              key={url}
              type="button"
              variant="outline"
              size="sm"
              className="h-auto max-w-full py-1 break-all whitespace-normal"
              onClick={() => void copyUrl(url)}
            >
              <span>{url}</span>
              {copiedUrl === url ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
            </Button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
