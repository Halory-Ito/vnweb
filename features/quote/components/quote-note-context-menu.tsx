'use client'

import { CopyIcon, EditIcon, Trash2Icon } from 'lucide-react'

import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from '@/components/ui/context-menu'

import type { ReactElement } from 'react'

type QuoteNoteContextMenuProps = {
  children: ReactElement
  onCopy: () => void
  onEdit: () => void
  onDelete: () => void
}

export function QuoteNoteContextMenu({
  children,
  onCopy,
  onEdit,
  onDelete,
}: QuoteNoteContextMenuProps) {
  return (
    <ContextMenu modal={false}>
      <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>
      <ContextMenuContent className="min-w-32">
        <ContextMenuItem onSelect={onCopy}>
          <CopyIcon />
          复制台词
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem onSelect={onEdit}>
          <EditIcon />
          编辑摘录
        </ContextMenuItem>
        <ContextMenuItem variant="destructive" onSelect={onDelete}>
          <Trash2Icon />
          删除摘录
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  )
}
