'use client'

import { Check, Copy } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'

import { copyTextWithFallback } from '../lib/copy-text'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

type AppLanAddressRowProps = {
  lanUrls: string[]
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
