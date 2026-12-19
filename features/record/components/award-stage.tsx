'use client'

import { motion, useReducedMotion } from 'motion/react'

import { useAwardStage, type Entry } from '../hooks/use-award-stage'
import AwardHero from './award-hero'
import AwardPodiumCard from './award-podium-card'

const easeOut = [0.23, 1, 0.32, 1] as const

export default function AwardStage({
  rows,
  moe,
  group,
}: {
  rows: Entry[]
  moe: boolean
  group: string
}) {
  const reduced = useReducedMotion()
  const items = useAwardStage(rows, moe)
  const winner = items[0]
  if (!winner) return null
  const podium = moe ? items.slice(1) : items

  return (
    <div>
      <AwardHero winner={winner} moe={moe} group={group} />

      {podium.length > 0 && (
        <section className="mx-auto max-w-[92rem] px-1 pt-6 pb-2 sm:pt-8">
          <motion.h2
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.14, ease: easeOut }}
            className="award-rule mb-5 text-lg tracking-[.22em] text-[#f6dfa9] sm:mb-6 sm:text-xl"
          >
            {moe ? [...new Set(podium.map((item) => item.label))].join(' · ') : group + '排名'}
          </motion.h2>

          <div className={'podium ' + (moe ? 'parallel' : '')}>
            {podium.map((item, i) => (
              <AwardPodiumCard
                key={item.title + '-' + i}
                item={item}
                index={i}
                moe={moe}
                group={group}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
