'use client'

import { motion } from 'motion/react'

import { useAwardTilt } from '../hooks/use-award-tilt'
import { AwardArtwork, Destination, Laurel } from './award-primitives'

export type PodiumItem = {
  title: string
  brand: string
  label: string
  cover: string
  rank?: number
  href?: string
}

const easeOut = [0.23, 1, 0.32, 1] as const

export default function AwardPodiumCard({
  item,
  index,
  moe,
  group,
}: {
  item: PodiumItem
  index: number
  moe: boolean
  group: string
}) {
  const tilt = useAwardTilt(moe ? 5 : index === 0 ? 7 : 6)
  const delay = moe ? 0.08 + index * 0.07 : index === 0 ? 0.06 : index === 1 ? 0.14 : 0.2

  return (
    <motion.article
      title={item.title + ' · ' + item.brand}
      initial={tilt.reduced ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.46, delay, ease: easeOut }}
      className="podium-slot"
    >
      <motion.div
        style={tilt.style}
        onPointerMove={tilt.handlers.onPointerMove}
        onPointerLeave={tilt.handlers.onPointerLeave}
        className="podium-card group"
      >
        <div
          className={
            'podium-card-surface ' +
            (item.cover ? '' : "bg-[url('/awards-dusk.webp')] bg-cover bg-[40%_center]")
          }
        >
          <Destination
            href={item.href}
            className="block size-full transition-transform duration-150 ease-out active:scale-[0.985]"
          >
            <div className="relative size-full">
              <AwardArtwork src={item.cover} className="podium-card-img" />
              <div
                aria-hidden="true"
                className="podium-card-scrim pointer-events-none absolute -inset-0.5"
              />
              <div aria-hidden="true" className="podium-card-sheen" />
              <motion.div
                aria-hidden="true"
                style={tilt.glareStyle}
                className="pointer-events-none absolute inset-0 mix-blend-screen"
              />

              <div className="medal">
                <Laurel />
                <span>{moe ? item.label : String(item.rank).padStart(2, '0')}</span>
                <Laurel flip />
              </div>

              <div className="absolute inset-x-3 bottom-3 transition-transform duration-200 ease-out group-hover:-translate-y-0.5">
                <h3 className="line-clamp-2 text-center font-medium">
                  {(group === '角色' || group === '配音') && item.brand + ' · '}
                  {item.title}
                </h3>
              </div>
            </div>
          </Destination>
        </div>
      </motion.div>
    </motion.article>
  )
}
