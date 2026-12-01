import { ImageOffIcon } from 'lucide-react'
import { useState } from 'react'

import { getCgDisplayName } from '@/features/cg/lib/cg-format'
import { buildGameImagePreviewUrl } from '@/lib/game-image-preview'
import { cn } from '@/lib/utils'

import type { CgRecord } from '@/types/cg'
import type { CSSProperties, MouseEvent } from 'react'

type CgGallerySlideProps = {
  cg: CgRecord
  offset: number
  duplicate: boolean
  onSelect: (event: MouseEvent<HTMLButtonElement>) => void
}

export function CgGallerySlide({ cg, offset, duplicate, onSelect }: CgGallerySlideProps) {
  const [failedSources, setFailedSources] = useState<string[]>([])
  const thumbnail = buildGameImagePreviewUrl(cg.thumbnail)
  const original = buildGameImagePreviewUrl(cg.url)
  const src = [thumbnail, original].find((url) => url && !failedSources.includes(url))
  const name = getCgDisplayName(cg)
  const distance = Math.abs(offset)
  const active = offset === 0
  const style = {
    '--cg-offset': offset,
    zIndex: 2 - distance,
  } as CSSProperties

  function renderImage() {
    return src ? (
      <img
        src={src}
        alt=""
        draggable={false}
        referrerPolicy="no-referrer"
        onError={() =>
          setFailedSources((previous) => (previous.includes(src) ? previous : [...previous, src]))
        }
        className="size-full object-cover"
      />
    ) : (
      <span className="flex size-full items-center justify-center text-neutral-400">
        <ImageOffIcon className="size-6" />
        <span className="sr-only">图片加载失败</span>
      </span>
    )
  }

  return (
    <button
      type="button"
      style={style}
      onClick={onSelect}
      aria-label={active ? `查看原图：${name}` : name}
      aria-hidden={duplicate || undefined}
      data-cg-center={active ? '' : undefined}
      tabIndex={active ? 0 : -1}
      className={cn(
        'focus-visible:ring-ring absolute top-1/2 left-1/2 aspect-[1.25] w-(--cg-width) -translate-1/2 rounded-[14px] outline-none focus-visible:ring-2 focus-visible:ring-offset-4 focus-visible:ring-offset-[#0a0a0a]',
        '[--cg-position:calc(var(--cg-offset)-var(--cg-drag-progress,0))] [--cg-distance:max(var(--cg-position),calc(-1*var(--cg-position)))] [--cg-near:clamp(-1,var(--cg-position),1)]',
        '[--cg-x:calc(var(--cg-width)*(var(--cg-position)/2+var(--cg-near)*var(--cg-near-spacing))+var(--cg-gap)*var(--cg-position))] [--cg-angle:clamp(-33deg,calc(-14deg*var(--cg-position)),33deg)] [--cg-scale:max(0.24,calc(1-min(1,var(--cg-distance))*(1-var(--cg-side-scale))-max(0,var(--cg-distance)-1)*0.045))]',
        'transform-[translateX(var(--cg-x))_perspective(1100px)_rotateY(var(--cg-angle))_scale(var(--cg-scale))] motion-safe:transition-transform motion-safe:duration-250 motion-safe:ease-out group-data-dragging/stage:transition-none',
        active ? 'cursor-zoom-in' : 'cursor-pointer',
      )}
    >
      <span className="relative block size-full overflow-hidden rounded-[inherit] bg-neutral-900">
        {renderImage()}
        <span className="pointer-events-none absolute inset-0 bg-black opacity-[min(0.35,calc(var(--cg-distance)*0.175))] group-data-dragging/stage:transition-none motion-safe:transition-opacity motion-safe:duration-250" />
      </span>
      {src ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-[calc(100%+1rem)] block h-full overflow-hidden rounded-[inherit] mask-[linear-gradient(to_bottom,black,transparent_68%)] opacity-[0.06]"
        >
          <span className="block size-full -scale-y-100">{renderImage()}</span>
        </span>
      ) : null}
    </button>
  )
}
