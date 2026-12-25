'use client'

import { ImageIcon, ImageOffIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

type DiscoverViewModeToggleProps = {
  noImageMode: boolean
  isSettingsLoading: boolean
  onNoImageModeChange: (checked: boolean) => void
}

export function DiscoverViewModeToggle({
  noImageMode,
  isSettingsLoading,
  onNoImageModeChange,
}: DiscoverViewModeToggleProps) {
  if (isSettingsLoading) {
    return <Skeleton className="size-9" aria-label="加载显示模式设置" />
  }

  const label = noImageMode ? '无图模式' : '封面模式'

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={label}
          aria-pressed={noImageMode}
          onClick={() => onNoImageModeChange(!noImageMode)}
        >
          {noImageMode ? <ImageOffIcon aria-hidden="true" /> : <ImageIcon aria-hidden="true" />}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}
