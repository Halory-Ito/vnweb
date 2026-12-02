'use client'

import { Check, Copy } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

type AppLanAddressRowProps = {
  lanUrls: string[]
}

async function copyTextWithFallback(text: string): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return
    } catch {
      // Fallback for non-HTTPS LAN origins where Clipboard API is unavailable.
    }
  }

  if (typeof document === 'undefined') {
    throw new Error('Clipboard unavailable')
  }

  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.setAttribute('readonly', '')
  textarea.style.position = 'fixed'
  textarea.style.top = '-9999px'
  document.body.appendChild(textarea)
  textarea.select()
  const ok = document.execCommand('copy')
  document.body.removeChild(textarea)
  if (!ok) {
    throw new Error('Copy failed')
  }
}

export function AppLanAddressRow({ lanUrls }: AppLanAddressRowProps) {
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null)
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        clearTimeout(resetTimerRef.current)
      }
    }
  }, [])

  const handleCopy = async (url: string) => {
    try {
      await copyTextWithFallback(url)
      setCopiedUrl(url)
      if (resetTimerRef.current !== null) {
        clearTimeout(resetTimerRef.current)
      }
      resetTimerRef.current = setTimeout(() => {
        setCopiedUrl(null)
      }, 1500)
      toast.success('已复制局域网访问地址')
    } catch {
      toast.error('复制失败')
    }
  }

  return (
    <div className="flex min-h-8 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <span className="shrink-0 text-sm font-medium">局域网访问地址</span>
      {lanUrls.length === 0 ? (
        <Badge variant="outline">未检测到局域网地址</Badge>
      ) : (
        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          {lanUrls.map((url) => {
            const isCopied = copiedUrl === url
            return (
              <Button
                key={url}
                type="button"
                variant="outline"
                size="sm"
                className="h-auto max-w-full py-1 break-all whitespace-normal"
                onClick={() => void handleCopy(url)}
              >
                <span>{url}</span>
                {isCopied ? (
                  <Check className="size-3.5 shrink-0" />
                ) : (
                  <Copy className="size-3.5 shrink-0" />
                )}
              </Button>
            )
          })}
        </div>
      )}
    </div>
  )
}
