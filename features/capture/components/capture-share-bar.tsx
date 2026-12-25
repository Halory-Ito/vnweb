'use client'

import {
  CrosshairIcon,
  Volume2,
  VolumeX,
  MousePointer2,
  Check,
  Copy,
  RadioIcon,
} from 'lucide-react'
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
    <>
      <Button
        type="button"
        size="icon"
        variant={sharing ? 'default' : 'outline'}
        title={sharing ? '停止共享' : '局域网共享'}
        aria-label={sharing ? '停止共享' : '局域网共享'}
        disabled={!sharing && disabled}
        onClick={sharing ? onStop : onStart}
      >
        <RadioIcon />
      </Button>
      {sharing && (
        <>
          <Button
            type="button"
            size="icon"
            variant={audio ? 'default' : 'outline'}
            aria-pressed={audio}
            aria-label="共享系统声音"
            title={audio ? '停止共享系统声音' : '共享系统声音'}
            onClick={onAudio}
            disabled={audioBusy}
          >
            {audio ? <Volume2 /> : <VolumeX />}
          </Button>
          <Button
            type="button"
            size="icon"
            variant={mouse ? 'destructive' : 'outline'}
            aria-pressed={mouse}
            aria-label="允许鼠标控制"
            title={mouse ? '禁止鼠标控制' : '允许鼠标控制'}
            disabled={busy}
            onClick={onMouse}
          >
            <MousePointer2 />
          </Button>
          {mouse && canAlign && (
            <Button
              type="button"
              size="icon"
              variant="outline"
              disabled={busy}
              onClick={onAlign}
              aria-label={windowMode ? '按桌面定位' : '按窗口定位'}
              title={windowMode ? '按桌面定位' : '按窗口定位'}
            >
              <CrosshairIcon />
            </Button>
          )}
        </>
      )}{' '}
      {sharing && urls.length > 0 ? (
        <div className="flex w-full min-w-0 flex-wrap gap-2">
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
    </>
  )
}
