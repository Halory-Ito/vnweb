'use client'

import { ListMusicIcon, PlusIcon, RotateCcwIcon, SearchIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

import type { ReactNode } from 'react'

type SongSearchToolbarProps = {
  keywordInput: string
  onKeywordInputChange: (val: string) => void
  onSearch: () => void
  onReset: () => void
  onCreate: () => void
  onImportFromOst: () => void
}

function ToolbarIconButton({
  label,
  onClick,
  children,
}: {
  label: string
  onClick: () => void
  children: ReactNode
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="rounded-full"
          aria-label={label}
          onClick={onClick}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

export function SongSearchToolbar({
  keywordInput,
  onKeywordInputChange,
  onSearch,
  onReset,
  onCreate,
  onImportFromOst,
}: SongSearchToolbarProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-2">
        <InputGroup className="flex-1 sm:w-64 sm:flex-initial">
          <InputGroupInput
            onKeyDown={(e) => {
              if (e.key === 'Enter') onSearch()
            }}
            onChange={(e) => onKeywordInputChange(e.target.value)}
            value={keywordInput}
            placeholder="搜索歌曲名称..."
          />
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
        </InputGroup>

        <ToolbarIconButton label="重置" onClick={onReset}>
          <RotateCcwIcon />
        </ToolbarIconButton>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <ToolbarIconButton label="从其他 OST 添加" onClick={onImportFromOst}>
          <ListMusicIcon />
        </ToolbarIconButton>
        <ToolbarIconButton label="添加歌曲" onClick={onCreate}>
          <PlusIcon />
        </ToolbarIconButton>
      </div>
    </div>
  )
}
