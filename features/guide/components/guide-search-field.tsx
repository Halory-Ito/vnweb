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

type GuideSearchFieldProps = {
  keyword: string
  onKeywordChange: (keyword: string) => void
}

export default function GuideSearchField({ keyword, onKeywordChange }: GuideSearchFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [expanded, setExpanded] = useState(false)
  const showInput = expanded || Boolean(keyword)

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
            aria-label="搜索攻略内容"
            onClick={() => setExpanded(true)}
          >
            <SearchIcon aria-hidden="true" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>搜索攻略内容</TooltipContent>
      </Tooltip>
    )
  }

  return (
    <div
      role="search"
      aria-label="搜索攻略内容"
      className="w-44 min-w-0 sm:w-72"
      onBlur={(event) => {
        const next = event.relatedTarget
        if (next instanceof Node && event.currentTarget.contains(next)) return
        if (!keyword) setExpanded(false)
      }}
    >
      <InputGroup className="h-9 min-w-0">
        <InputGroupAddon>
          <SearchIcon className="size-4" aria-hidden="true" />
        </InputGroupAddon>
        <InputGroupInput
          ref={inputRef}
          type="search"
          placeholder="搜索攻略内容..."
          aria-label="搜索攻略内容"
          value={keyword}
          onChange={(event) => onKeywordChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Escape') return
            event.preventDefault()
            if (keyword) onKeywordChange('')
            setExpanded(false)
          }}
          className="[&::-webkit-search-cancel-button]:hidden"
        />
        {keyword ? (
          <InputGroupAddon align="inline-end">
            <InputGroupButton
              type="button"
              size="icon-xs"
              aria-label="清除搜索内容"
              onClick={() => {
                onKeywordChange('')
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
