import { ChartBarDecreasingIcon, Grid3X3Icon, TrophyIcon } from 'lucide-react'
import Link from 'next/link'

import styles from './record-fun.module.css'
import { Button } from '@/components/ui/button'

const activities = [
  { href: '/record/fun/collage', title: '游戏九宫格', icon: Grid3X3Icon },
  { href: '/record/fun/awards', title: '游戏大赏', icon: TrophyIcon },
  { href: '/record/fun/tiers', title: '从拉到夯', icon: ChartBarDecreasingIcon },
] as const

export default function RecordFun() {
  return (
    <nav
      aria-label="趣味功能"
      className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,10rem),1fr))] gap-3 pt-2"
    >
      {activities.map(({ href, title, icon: Icon }) => (
        <Button
          key={href}
          asChild
          variant="outline"
          className="group h-32 flex-col gap-3 rounded-xl"
        >
          <Link
            href={href}
            prefetch={false}
            className={Icon === TrophyIcon ? styles.award : undefined}
          >
            {Icon === TrophyIcon ? (
              <span aria-hidden="true" className={styles.emblem}>
                <svg className={styles.wreath} viewBox="0 0 112 48" fill="currentColor">
                  {[false, true].map((mirror) => (
                    <g
                      key={String(mirror)}
                      transform={mirror ? 'translate(112 0) scale(-1 1)' : undefined}
                    >
                      <path d="M40 45Q10 40 10 10" fill="none" stroke="currentColor" />
                      {[0, 1, 2, 3, 4].map((i) => (
                        <path
                          key={i}
                          transform={`rotate(${-i * 17} 45 10)`}
                          d="M10 14Q3 10 5 2Q11 6 10 14M10 17Q11 9 18 7Q17 14 10 17"
                        />
                      ))}
                    </g>
                  ))}
                </svg>
                <Icon className="size-8 stroke-[1.5]" />
                <span />
                <span />
                <span />
              </span>
            ) : (
              <Icon className="text-primary size-8 stroke-[1.5] motion-safe:transition-transform motion-safe:group-hover:scale-110" />
            )}
            {title}
          </Link>
        </Button>
      ))}
    </nav>
  )
}
