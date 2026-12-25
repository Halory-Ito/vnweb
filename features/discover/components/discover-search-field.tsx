'use client'

import { SearchIcon, XIcon } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

type DiscoverSearchFieldProps = {
  searchInput: string
  onSearchInputChange: (value: string) => void
  onClearSearch: () => void
}

export function DiscoverSearchField({
  searchInput,
  onSearchInputChange,
  onClearSearch,
}: DiscoverSearchFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [composition, setComposition] = useState<string | null>(null)
  const [expanded, setExpanded] = useState(false)
  const value = composition ?? searchInput
  const showInput = expanded || Boolean(value)

  useLayoutEffect(() => {
    if (showInput) inputRef.current?.focus()
  }, [showInput])

  if (!showInput) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="检索外部游戏"
            onClick={() => setExpanded(true)}
          >
            <SearchIcon aria-hidden="true" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>检索外部游戏</TooltipContent>
      </Tooltip>
    )
  }

  return (
    <div
      role="search"
      aria-label="检索外部游戏"
      className="min-w-0 flex-1 sm:max-w-72"
      onBlur={(event) => {
        const next = event.relatedTarget
        if (next instanceof Node && event.currentTarget.contains(next)) return
        if (!(composition ?? searchInput)) setExpanded(false)
      }}
    >
      <InputGroup className="h-9 min-w-0">
        <InputGroupAddon>
          <SearchIcon className="size-4" aria-hidden="true" />
        </InputGroupAddon>
        <InputGroupInput
          ref={inputRef}
          type="search"
          placeholder="检索外部游戏"
          aria-label="检索外部游戏"
          value={value}
          onCompositionStart={(event) => setComposition(event.currentTarget.value)}
          onCompositionEnd={(event) => {
            setComposition(null)
            onSearchInputChange(event.currentTarget.value)
          }}
          onChange={(event) =>
            composition === null
              ? onSearchInputChange(event.target.value)
              : setComposition(event.target.value)
          }
          onKeyDown={(event) => {
            if (event.key !== 'Escape') return
            event.preventDefault()
            setComposition(null)
            if (searchInput) onClearSearch()
            setExpanded(false)
          }}
          className="[&::-webkit-search-cancel-button]:hidden"
        />
        {searchInput ? (
          <InputGroupAddon align="inline-end">
            <InputGroupButton
              type="button"
              size="icon-xs"
              aria-label="清除检索关键词"
              onClick={() => {
                setComposition(null)
                onClearSearch()
                inputRef.current?.focus()
              }}
            >
              <XIcon className="size-3.5" aria-hidden="true" />
            </InputGroupButton>
          </InputGroupAddon>
        ) : null}
      </InputGroup>
    </div>
  )
}
