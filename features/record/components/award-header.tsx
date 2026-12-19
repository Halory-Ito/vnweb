'use client'

import { ArrowLeftIcon, ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import { motion } from 'motion/react'
import Link from 'next/link'

import type { RefObject } from 'react'

type AwardHeaderProps = {
  rail: RefObject<HTMLDivElement | null>
  isMoe: boolean
  switchAward: (next: boolean) => void
  years: string[]
  selected: string
  previous?: string
  next?: string
  setYear: (year?: string) => void
  groups: string[]
  current: string
  setGroup: (group: string) => void
}

const indicatorSpring = { type: 'spring' as const, stiffness: 380, damping: 32, mass: 0.7 }

export default function AwardHeader(props: AwardHeaderProps) {
  const { rail, isMoe, switchAward, years, selected, previous, next, setYear } = props
  const { groups, current, setGroup } = props

  return (
    <header className="relative z-10 text-center">
      <div className="flex items-center justify-between gap-3 px-3 pt-3 sm:px-5 sm:pt-4">
        <Link
          className="awards-back-link inline-flex h-9 items-center gap-2 px-3 text-sm"
          href="/record/fun"
        >
          <ArrowLeftIcon size={16} />
          返回
        </Link>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }}
        className="pointer-events-none mt-2 min-[760px]:-mt-7"
      >
        <div className="award-rule text-xs tracking-[.42em] text-[#edca93]">◇ GAME AWARDS ◇</div>
        <h1 className="awards-title my-1.5 text-[clamp(1.8rem,4.4cqw,3.2rem)] font-semibold tracking-[.22em]">
          游戏大赏
        </h1>
      </motion.div>

      <div className="mt-2 flex justify-center gap-4 sm:gap-10">
        {['美少女游戏大赏', '萌系游戏大赏'].map((name, i) => {
          const active = isMoe === Boolean(i)
          return (
            <button
              key={name}
              type="button"
              className="awards-type-btn h-9 px-3 text-sm tracking-wider sm:px-5 sm:text-base"
              aria-pressed={active}
              onClick={() => switchAward(Boolean(i))}
            >
              <span className="relative z-10">{name}</span>
              {active && (
                <motion.span
                  layoutId="award-type-indicator"
                  transition={indicatorSpring}
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-linear-to-r from-transparent via-[#ffd98a] to-transparent shadow-[0_0_12px_#f5b94d]"
                />
              )}
            </button>
          )
        })}
      </div>

      <div className="mx-auto mt-2 flex max-w-2xl items-center justify-center gap-2 px-3 py-1.5">
        <button
          type="button"
          className="awards-rail-btn grid size-9 shrink-0 place-items-center"
          aria-label="上一年"
          disabled={!previous}
          onClick={() => setYear(previous)}
        >
          <ChevronLeftIcon size={18} />
        </button>

        <div className="relative min-w-0 flex-1">
          <div className="awards-rail-spine" />
          <div
            ref={rail}
            className="awards-rail-mask relative flex snap-x [scrollbar-width:none] overflow-x-auto motion-safe:scroll-smooth"
          >
            {years
              .slice()
              .reverse()
              .map((y) => {
                const active = selected === y
                return (
                  <button
                    key={y}
                    type="button"
                    className="awards-year-btn relative h-11 w-1/3 shrink-0 snap-center tabular-nums sm:w-1/6"
                    aria-current={active}
                    onClick={() => setYear(y)}
                  >
                    <span
                      className={
                        'inline-block transition-transform duration-200 ease-out ' +
                        (active ? 'scale-125 font-semibold' : 'scale-100 text-sm')
                      }
                    >
                      {y}
                    </span>
                    {active && (
                      <motion.span
                        layoutId="award-year-diamond"
                        transition={indicatorSpring}
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 text-xs leading-none text-[#ffe29e] drop-shadow-[0_0_8px_#f5b94d]"
                      >
                        ◇
                      </motion.span>
                    )}
                  </button>
                )
              })}
          </div>
        </div>

        <button
          type="button"
          className="awards-rail-btn grid size-9 shrink-0 place-items-center"
          aria-label="下一年"
          disabled={!next}
          onClick={() => setYear(next)}
        >
          <ChevronRightIcon size={18} />
        </button>
      </div>

      {groups.length > 1 && (
        <div className="mx-auto mt-1 mb-4 flex max-w-4xl flex-wrap justify-center gap-2 px-3">
          {groups.map((g) => {
            const active = g === current
            return (
              <button
                key={g}
                type="button"
                className="awards-group-btn h-9 px-3.5 text-sm tracking-wide"
                aria-pressed={active}
                onClick={() => setGroup(g)}
              >
                {active && (
                  <motion.span
                    layoutId="award-group-pill"
                    transition={indicatorSpring}
                    className="pointer-events-none absolute inset-0 rounded-[inherit] bg-[#f5cd7e22] shadow-[inset_0_0_16px_#f5cd7e24]"
                  />
                )}
                <span className="relative z-10">{g}</span>
              </button>
            )
          })}
        </div>
      )}
    </header>
  )
}
