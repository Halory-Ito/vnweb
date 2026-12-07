'use client'

import { useAtomValue } from 'jotai'
import { ArrowLeftIcon, ArrowRightIcon } from 'lucide-react'
import { useSelectedLayoutSegment, useRouter } from 'next/navigation'

import MobileHeaderMenu from './mobile-header-menu'
import R18Switch from './r18-switch'
import ThemeSwitch from './theme-switch'
import { Button } from '@/components/ui/button'
import { AgentDrawerTrigger } from '@/features/agent'
import { CommandPaletteTrigger } from '@/features/command-palette'
import GameHeaderControls from '@/features/game/components/game-header-controls'
import GameAddButton from '@/features/game/components/import/game-add-button'
import {
  HeaderLyrics,
  effectiveFloatingPlayerHiddenAtom,
  headerLyricsVisibleAtom,
} from '@/features/ost'
import { cn } from '@/lib/utils'

import type { ReactNode } from 'react'

export function AppHeaderActions({
  mobileNav,
  onOpenAgent,
  windowControls,
}: {
  mobileNav: ReactNode
  onOpenAgent: () => void
  windowControls?: ReactNode
}) {
  const section = useSelectedLayoutSegment()
  const router = useRouter()
  const showHeaderLyrics = useAtomValue(headerLyricsVisibleAtom)
  const floatingPlayerHidden = useAtomValue(effectiveFloatingPlayerHiddenAtom)

  return (
    <>
      <div className="flex shrink-0 items-center gap-2 md:gap-4">
        <div className="md:hidden">{mobileNav}</div>
        <div className="hidden items-center gap-4 md:flex">
          <Button onClick={router.back} variant="outline" size="icon" aria-label="返回">
            <ArrowLeftIcon />
          </Button>
          <Button onClick={router.forward} variant="outline" size="icon" aria-label="前进">
            <ArrowRightIcon />
          </Button>
          <GameAddButton desktopOnly />
        </div>
      </div>

      {section === 'game' ? (
        <div
          className={cn(
            'order-last w-full min-w-0 md:order-none md:w-auto md:flex-1',
            showHeaderLyrics &&
              (floatingPlayerHidden
                ? 'md:w-28 md:flex-none lg:w-56 xl:w-64'
                : 'lg:w-56 lg:flex-none xl:w-64'),
          )}
        >
          <GameHeaderControls />
        </div>
      ) : null}

      {showHeaderLyrics ? (
        <HeaderLyrics
          className={section === 'game' && !floatingPlayerHidden ? 'md:hidden lg:flex' : undefined}
        />
      ) : null}

      <div className="ml-auto flex shrink-0 items-center gap-2 md:gap-4">
        <CommandPaletteTrigger />
        <div className="hidden items-center gap-4 md:flex">
          <R18Switch />
          <ThemeSwitch />
        </div>
        <AgentDrawerTrigger onClick={onOpenAgent} />
        <MobileHeaderMenu />
        {windowControls}
      </div>
    </>
  )
}
