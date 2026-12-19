'use client'

import { ArrowUpRightIcon, StarIcon } from 'lucide-react'
import { motion, useMotionValue, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'

import { useAwardCovers, type Entry } from '../hooks/use-award-stage'
import AwardPreview, { type PreviewEntry } from './award-preview'
import { AwardArtwork, Destination } from './award-primitives'

import type { PointerEvent } from 'react'

const easeOut = [0.23, 1, 0.32, 1] as const
// The artwork endpoint accepts six IDs per request.
const batchSize = 6
const previewW = 288
const previewH = 224

function AwardBatch({
  rows,
  offset,
  eager,
  onPreview,
}: {
  rows: Entry[]
  offset: number
  eager: boolean
  onPreview: (entry: PreviewEntry | null) => void
}) {
  const reduced = useReducedMotion()
  const sentinelRef = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(eager)

  useEffect(() => {
    if (visible || !sentinelRef.current) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { rootMargin: '280px 0px' },
    )
    observer.observe(sentinelRef.current)
    return () => observer.disconnect()
  }, [visible])

  const items = useAwardCovers(rows, visible)

  return (
    <div ref={sentinelRef}>
      <ol className="divide-y divide-[#f5cd7e1f]">
        {items.map(({ label, title, brand, src, href, inLibrary }, i) => {
          const delay = Math.min((offset + i) * 0.03, 0.21)
          return (
            <motion.li
              key={offset + i}
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ duration: 0.32, delay, ease: easeOut }}
              onPointerEnter={(event) => {
                if (event.pointerType === 'mouse' && src) onPreview({ src, title, label, brand })
              }}
              onPointerLeave={() => onPreview(null)}
              className="awards-list-row group grid grid-cols-[4.25rem_5.25rem_minmax(0,1fr)] items-center gap-x-2.5 px-3 py-3 sm:grid-cols-[5.5rem_7.25rem_minmax(0,1fr)_24%] sm:gap-x-4 sm:px-4"
            >
              <span className="row-span-2 text-sm tracking-wide text-[#f3cf97] tabular-nums sm:row-span-1">
                {label}
              </span>

              <span className="awards-list-thumb relative row-span-2 aspect-video overflow-hidden bg-[url('/awards-dusk.webp')] bg-cover bg-right sm:row-span-1">
                <AwardArtwork src={src} loading="lazy" />
              </span>

              <span className="min-w-0 wrap-anywhere text-[#fff4e0]">
                {href ? (
                  <Destination
                    href={href}
                    className="inline-flex max-w-full items-center gap-1.5 transition-colors duration-150 ease-out group-hover:text-[#ffe29e]"
                  >
                    {inLibrary && (
                      <StarIcon
                        aria-label="已入库"
                        className="size-3.5 shrink-0 fill-[#ffd882] text-[#ffd882]"
                      />
                    )}
                    <span className="min-w-0 wrap-anywhere">{title}</span>
                    <ArrowUpRightIcon
                      aria-hidden="true"
                      className="size-3.5 shrink-0 opacity-0 transition-[opacity,transform] duration-200 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-80"
                    />
                  </Destination>
                ) : (
                  title
                )}
              </span>

              <span className="text-sm wrap-anywhere text-[#e8dcc8]/70 sm:text-right">{brand}</span>
            </motion.li>
          )
        })}
      </ol>
    </div>
  )
}

export default function AwardList({ rows, heading }: { rows: Entry[]; heading?: string }) {
  const [preview, setPreview] = useState<PreviewEntry | null>(null)
  const previewX = useMotionValue(-999)
  const previewY = useMotionValue(-999)

  function handlePointerMove(event: PointerEvent<HTMLElement>) {
    if (event.pointerType !== 'mouse') return
    const maxX = window.innerWidth - previewW - 20
    const maxY = window.innerHeight - previewH - 20
    const nextX = event.clientX + 24 > maxX ? event.clientX - previewW - 20 : event.clientX + 24
    const nextY = Math.min(Math.max(16, event.clientY - previewH / 2), Math.max(16, maxY))
    previewX.set(nextX)
    previewY.set(nextY)
  }

  if (!rows.length) return null

  return (
    <section onPointerMove={handlePointerMove} onPointerLeave={() => setPreview(null)}>
      {heading && (
        <h2 className="award-rule mb-4 text-lg tracking-[.22em] text-[#f6dfa9] sm:text-xl">
          {heading}
        </h2>
      )}
      <div className="divide-y divide-[#f5cd7e1f]">
        {Array.from({ length: Math.ceil(rows.length / batchSize) }, (_, i) => (
          <AwardBatch
            key={i}
            offset={i * batchSize}
            eager={i < 2}
            rows={rows.slice(i * batchSize, (i + 1) * batchSize)}
            onPreview={setPreview}
          />
        ))}
      </div>
      <AwardPreview item={preview} x={previewX} y={previewY} />
    </section>
  )
}
