'use client'

import { useAtom } from 'jotai'
import { SearchIcon, XIcon } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'

import { gameSearchAtom } from '@/atom/global'
import { Button } from '@/components/ui/button'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

export default function GameHeaderControls({
  className,
  collapsible = false,
}: {
  className?: string
  collapsible?: boolean
}) {
  const [search, setSearch] = useAtom(gameSearchAtom)
  const inputRef = useRef<HTMLInputElement>(null)
  const [composition, setComposition] = useState<string | null>(null)
  const [expanded, setExpanded] = useState(false)
  const value = composition ?? search
  const showInput = !collapsible || expanded || Boolean(value)

  useLayoutEffect(() => {
    if (collapsible && showInput) inputRef.current?.focus()
  }, [collapsible, showInput])

  if (!showInput) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="搜索游戏"
            onClick={() => setExpanded(true)}
          >
            <SearchIcon aria-hidden="true" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>搜索游戏</TooltipContent>
      </Tooltip>
    )
  }

  return (
    <div
      role="search"
      aria-label="搜索游戏"
      className={cn('min-w-0', collapsible ? 'w-44 sm:w-56' : 'w-full', className)}
      onBlur={
        collapsible
          ? (event) => {
              const next = event.relatedTarget
              if (next instanceof Node && event.currentTarget.contains(next)) return
              if (!(composition ?? search)) setExpanded(false)
            }
          : undefined
      }
    >
      <InputGroup className="h-9 min-w-0">
        <InputGroupAddon>
          <SearchIcon className="size-4" />
        </InputGroupAddon>
        <InputGroupInput
          ref={inputRef}
          type="search"
          placeholder="搜索游戏"
          aria-label="搜索游戏"
          value={value}
          onCompositionStart={(event) => setComposition(event.currentTarget.value)}
          onCompositionEnd={(event) => {
            setComposition(null)
            setSearch(event.currentTarget.value)
          }}
          onChange={(event) =>
            composition === null
              ? setSearch(event.target.value)
              : setComposition(event.target.value)
          }
          onKeyDown={
            collapsible
              ? (event) => {
                  if (event.key !== 'Escape') return
                  event.preventDefault()
                  setComposition(null)
                  if (search) setSearch('')
                  setExpanded(false)
                }
              : undefined
          }
          className="[&::-webkit-search-cancel-button]:hidden"
        />
        {search ? (
          <InputGroupAddon align="inline-end">
            <InputGroupButton
              type="button"
              size="icon-xs"
              aria-label="清除搜索内容"
              onClick={() => {
                setSearch('')
                inputRef.current?.focus()
              }}
            >
              <XIcon className="size-3.5" />
            </InputGroupButton>
          </InputGroupAddon>
        ) : null}
      </InputGroup>
    </div>
  )
}
