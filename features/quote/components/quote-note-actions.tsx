'use client'

import { EditIcon, Trash2Icon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

type QuoteNoteActionsProps = {
  onEdit: () => void
  onDelete: () => void
}

export function QuoteNoteActions({ onEdit, onDelete }: QuoteNoteActionsProps) {
  return (
    <div
      onClick={(event) => event.stopPropagation()}
      className="bg-background/95 absolute top-2.5 right-2.5 z-10 flex items-center gap-0.5 rounded-full border px-1 py-0.5 shadow-xs"
    >
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            size="icon-xs"
            variant="ghost"
            className="rounded-full"
            onClick={onEdit}
            aria-label="编辑摘录"
          >
            <EditIcon className="size-3.5" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>编辑</TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            size="icon-xs"
            variant="ghost"
            className="text-destructive hover:text-destructive rounded-full"
            onClick={onDelete}
            aria-label="删除摘录"
          >
            <Trash2Icon className="size-3.5" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>删除</TooltipContent>
      </Tooltip>
    </div>
  )
}
