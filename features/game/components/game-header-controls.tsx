'use client'

import { useAtom } from 'jotai'
import { SearchIcon, XIcon } from 'lucide-react'

import { gameSearchAtom } from '@/atom/global'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group'
import { cn } from '@/lib/utils'

export default function GameHeaderControls({ className }: { className?: string }) {
  const [search, setSearch] = useAtom(gameSearchAtom)

  return (
    <InputGroup className={cn('h-9 min-w-0', className)}>
      <InputGroupAddon>
        <SearchIcon className="size-4" />
      </InputGroupAddon>
      <InputGroupInput
        type="search"
        placeholder="搜索游戏"
        aria-label="搜索游戏"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        className="[&::-webkit-search-cancel-button]:hidden"
      />
      {search ? (
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            type="button"
            size="icon-xs"
            aria-label="清除搜索内容"
            onClick={() => setSearch('')}
          >
            <XIcon className="size-3.5" />
          </InputGroupButton>
        </InputGroupAddon>
      ) : null}
    </InputGroup>
  )
}
