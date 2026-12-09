'use client'

import { useAtomValue } from 'jotai'
import { ArrowLeftIcon, ArrowRightIcon } from 'lucide-react'
import { useRouter } from 'next/navigation'

import MobileHeaderMenu from './mobile-header-menu'
import R18Switch from './r18-switch'
import ThemeSwitch from './theme-switch'
import { Button } from '@/components/ui/button'
import { AgentDrawerTrigger } from '@/features/agent'
import { CommandPaletteTrigger } from '@/features/command-palette'
import { GameAddButton } from '@/features/game'
import { HeaderLyrics, headerLyricsVisibleAtom } from '@/features/ost'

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
  const router = useRouter()
  const showHeaderLyrics = useAtomValue(headerLyricsVisibleAtom)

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

      {showHeaderLyrics ? <HeaderLyrics /> : null}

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
