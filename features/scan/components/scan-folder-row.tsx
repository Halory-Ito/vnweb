import { ChevronRightIcon, FolderIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'

import type { SubdirItem } from '../types'

type Props = {
  item: SubdirItem
  selected: boolean
  onToggle: () => void
  onOpen: () => void
}

export function ScanFolderRow({ item, selected, onToggle, onOpen }: Props) {
  return (
    <div
      data-selected={selected}
      className="hover:bg-accent data-[selected=true]:bg-primary/10 flex min-w-0 items-center gap-2 rounded-md pl-2"
    >
      <Checkbox aria-label={`选择 ${item.name}`} checked={selected} onCheckedChange={onToggle} />
      <button
        type="button"
        title={item.path}
        aria-label={`打开 ${item.name}`}
        className="focus-visible:ring-ring flex min-w-0 flex-1 items-center gap-2 rounded py-2 text-left text-sm select-none focus-visible:ring-2"
        onClick={(event) => {
          if (event.detail === 0) onOpen()
          else if (event.detail === 1) onToggle()
        }}
        onDoubleClick={onOpen}
      >
        <FolderIcon aria-hidden="true" className="text-primary size-4 shrink-0" />
        <span className="truncate">{item.name}</span>
      </button>
      <Button variant="ghost" size="icon-sm" aria-label={`进入 ${item.name}`} onClick={onOpen}>
        <ChevronRightIcon aria-hidden="true" />
      </Button>
    </div>
  )
}
