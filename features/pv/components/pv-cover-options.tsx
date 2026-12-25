import { Check, ChevronDown } from 'lucide-react'
import { useState } from 'react'

import { usePvCoverOptions } from '../hooks/use-pv-cover-options'
import { pvCoverOptions } from '../lib/pv-cover-options'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Spinner } from '@/components/ui/spinner'

type Props = { url: string; original?: string; selected?: string; onSelect: (src: string) => void }

function Choices({ url, original, selected, onSelect }: Props) {
  const options = usePvCoverOptions(url, original)
  if (!options) return <Spinner className="mx-auto my-3 size-5" aria-label="正在读取封面尺寸" />
  if (!options.length)
    return (
      <p role="status" className="p-2 text-sm">
        未能加载视频封面
      </p>
    )
  return (
    <div className="grid grid-cols-2 gap-2">
      {options.map(({ src, width, height }) => (
        <button
          key={src}
          type="button"
          aria-pressed={selected === src}
          onClick={() => onSelect(src)}
          className="hover:bg-muted aria-pressed:bg-accent flex min-w-0 cursor-pointer flex-col items-center gap-1 rounded-md p-1 text-xs"
        >
          <img
            src={src}
            referrerPolicy="no-referrer"
            alt=""
            className="aspect-video w-full rounded-sm bg-black object-contain"
          />
          <span className="flex items-center gap-1">
            {selected === src && <Check className="size-3" />}
            {width} × {height}
          </span>
        </button>
      ))}
    </div>
  )
}

export function PvCoverOptions(props: Props) {
  const [open, setOpen] = useState(false)
  if (!pvCoverOptions(props.url, props.original).length) return null
  return (
    <Popover open={open} onOpenChange={setOpen} modal>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" size="sm">
          视频封面
          <ChevronDown />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        aria-label="选择视频封面尺寸"
        className="max-h-[min(60dvh,var(--radix-popover-content-available-height))] w-80 max-w-[calc(100vw-2rem)] overflow-y-auto p-2"
      >
        <Choices
          {...props}
          onSelect={(src) => {
            props.onSelect(src)
            setOpen(false)
          }}
        />
      </PopoverContent>
    </Popover>
  )
}
