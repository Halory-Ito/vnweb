'use client'

import { useSetAtom } from 'jotai'
import { CommandIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { commandPaletteOpenAtom } from '@/features/command-palette/lib/command-palette-config'

export function CommandPaletteTrigger() {
  const setOpen = useSetAtom(commandPaletteOpenAtom)

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => setOpen(true)}
          aria-label="打开全局命令面板"
          className="xl:w-auto xl:gap-2 xl:px-3"
        >
          <CommandIcon className="size-4" />
          <span className="hidden text-sm xl:inline">搜索或执行命令</span>
          <span className="text-muted-foreground hidden text-xs xl:inline">Ctrl K</span>
        </Button>
      </TooltipTrigger>
      <TooltipContent>全局命令面板（Ctrl + K）</TooltipContent>
    </Tooltip>
  )
}
