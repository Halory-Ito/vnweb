'use client'

import { ArrowUpRightIcon } from 'lucide-react'
import { motion, useScroll, useTransform } from 'motion/react'
import { useRef } from 'react'

import { useAwardAccent } from '../hooks/use-award-accent'
import { useStageParallax } from '../hooks/use-award-tilt'
import {
  AwardArtwork,
  AwardCornerOrnaments,
  AwardSparkles,
  Destination,
  Laurel,
} from './award-primitives'

export type StageWinner = {
  title: string
  brand: string
  label: string
  hero: string
  fallback?: string
  original?: string
  href?: string
}

const easeOut = [0.23, 1, 0.32, 1] as const

export default function AwardHero({
  winner,
  moe,
  group,
}: {
  winner: StageWinner
  moe: boolean
  group: string
}) {
  const sectionRef = useRef<HTMLElement>(null)
  const parallax = useStageParallax()
  const accentRgb = useAwardAccent(winner.hero)
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  })
  const scrollShift = useTransform(scrollYProgress, [0, 1], ['0%', '12%'])
  const scrollFade = useTransform(scrollYProgress, [0, 0.9], [1, 0.45])
  const isLong = winner.title.length > 10

  return (
    <section
      ref={sectionRef}
      className="award-hero"
      onPointerMove={parallax.handlers.onPointerMove}
      onPointerLeave={parallax.handlers.onPointerLeave}
    >
      <motion.div
        aria-hidden="true"
        style={parallax.reduced ? undefined : { y: scrollShift, opacity: scrollFade }}
        className="pointer-events-none absolute -inset-6 z-0"
      >
        <motion.div style={parallax.mediaStyle} className="size-full">
          <div className="award-hero-kenburns relative size-full bg-[url('/awards-dusk.webp')] bg-cover bg-[78%_center]">
            <AwardArtwork src={winner.hero} fallback={winner.fallback} />
          </div>
        </motion.div>
      </motion.div>

      <div
        aria-hidden="true"
        className="award-hero-ambient pointer-events-none absolute inset-0 z-[1]"
        style={{
          background: `radial-gradient(64% 90% at 72% 44%, rgba(${accentRgb}, 0.24) 0%, transparent 72%), radial-gradient(50% 70% at 16% 100%, rgba(${accentRgb}, 0.16) 0%, transparent 70%)`,
        }}
      />
      <div
        aria-hidden="true"
        className="award-hero-scrim pointer-events-none absolute inset-0 z-[1]"
      />
      <div
        aria-hidden="true"
        className="award-hero-beams pointer-events-none absolute inset-0 z-[1]"
      />
      <div aria-hidden="true" className="award-hero-sheen z-[1]" />
      <motion.div
        aria-hidden="true"
        style={parallax.spotlightStyle}
        className="pointer-events-none absolute inset-0 z-[1]"
      />

      <AwardSparkles />
      <AwardCornerOrnaments />

      <div className="relative z-10 w-[72%] px-[4%] text-center sm:w-[56%] sm:px-[5%]">
        <motion.div
          initial={parallax.reduced ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.42, ease: easeOut }}
          className="inline-flex items-center justify-center gap-2 text-sm tracking-[.18em] text-[#ffe09a] sm:text-base"
        >
          <Laurel />
          <span>{moe ? winner.label : group + '第一名'}</span>
          <Laurel flip />
        </motion.div>

        <motion.h2
          initial={parallax.reduced ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.52, delay: 0.08, ease: easeOut }}
          className={
            'award-hero-title group my-3 font-semibold text-balance ' +
            (isLong
              ? 'text-[clamp(1.25rem,3.6cqw,3.15rem)] leading-tight'
              : 'text-[clamp(1.8rem,6.2cqw,5.1rem)] leading-[1.08]')
          }
        >
          <Destination
            href={winner.href}
            className="inline-flex items-center justify-center gap-2 transition-transform duration-200 ease-out active:scale-[0.98]"
          >
            <span>{winner.title}</span>
            {winner.href && (
              <ArrowUpRightIcon
                aria-hidden="true"
                className="size-[0.42em] min-h-4 min-w-4 shrink-0 text-[#ffe09a] opacity-60 transition-[opacity,transform] duration-200 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100"
              />
            )}
          </Destination>
        </motion.h2>

        {winner.original && winner.original !== winner.title && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.86 }}
            transition={{ duration: 0.4, delay: 0.16, ease: easeOut }}
            className="mb-2.5 text-sm tracking-wide text-[#f7e9cf]"
          >
            {winner.original}
          </motion.p>
        )}

        <motion.p
          initial={parallax.reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.44, delay: 0.2, ease: easeOut }}
          className="award-rule text-sm tracking-[.14em] text-[#f5dba9] sm:text-base"
        >
          {winner.brand}
        </motion.p>
      </div>
    </section>
  )
}
