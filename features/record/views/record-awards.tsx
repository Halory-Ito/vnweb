'use client'

import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'motion/react'

import AwardHeader from '../components/award-header'
import AwardList from '../components/award-list'
import AwardStage from '../components/award-stage'
import { useGameAwards } from '../hooks/use-game-awards'
import './awards.css'

const easeOut = [0.23, 1, 0.32, 1] as const

export default function RecordAwards() {
  const a = useGameAwards()
  const reduced = useReducedMotion()
  const viewKey = `${a.isMoe}-${a.selected}-${a.current}`

  return (
    <MotionConfig reducedMotion="user">
      <div className="awards">
        <AwardHeader
          rail={a.rail}
          isMoe={a.isMoe}
          switchAward={a.switchAward}
          years={a.years}
          selected={a.selected}
          previous={a.previous}
          next={a.next}
          setYear={a.setYear}
          groups={a.groups}
          current={a.current}
          setGroup={a.setGroup}
        />

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={viewKey}
            initial={reduced ? { opacity: 0 } : { opacity: 0, x: a.direction * 18, scale: 0.992 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={
              reduced
                ? { opacity: 0, transition: { duration: 0.14 } }
                : {
                    opacity: 0,
                    x: a.direction * -14,
                    transition: { duration: 0.16, ease: easeOut },
                  }
            }
            transition={{ duration: 0.32, ease: easeOut }}
          >
            {a.main.length > 0 && <AwardStage rows={a.main} moe={a.isMoe} group={a.current} />}
            <div className="mx-auto max-w-6xl px-3 py-6 sm:px-6 sm:py-8">
              <AwardList rows={a.items} heading={a.main.length === 0 ? a.current : undefined} />
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </MotionConfig>
  )
}
