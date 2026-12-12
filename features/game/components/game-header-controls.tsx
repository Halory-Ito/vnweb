'use client'

import { useAtom } from 'jotai'
import { SearchIcon, XIcon } from 'lucide-react'
import { useState } from 'react'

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

  const [composition, setComposition] = useState<string | null>(null)
  return (
    <InputGroup className={cn('h-9 min-w-0', className)}>
      <InputGroupAddon>
        <SearchIcon className="size-4" />
      </InputGroupAddon>
      <InputGroupInput
        type="search"
        placeholder="搜索游戏"
        aria-label="搜索游戏"
        value={composition ?? search}
        onCompositionStart={(event) => setComposition(event.currentTarget.value)}
        onCompositionEnd={(event) => {
          setComposition(null)
          setSearch(event.currentTarget.value)
        }}
        onChange={(event) =>
          composition === null ? setSearch(event.target.value) : setComposition(event.target.value)
        }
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
