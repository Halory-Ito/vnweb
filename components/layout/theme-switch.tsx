'use client'

import { MoonIcon, SunIcon } from 'lucide-react'
import { useTheme } from 'next-themes'

import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useHydrated } from '@/hooks/use-hydrated'

const ThemeSwitch = () => {
  const hydrated = useHydrated()
  const { resolvedTheme, setTheme } = useTheme()

  return (
    <>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            disabled={!hydrated || !resolvedTheme}
            className="disabled:opacity-100"
            onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
            aria-label="切换主题"
          >
            <MoonIcon className="hidden dark:block" aria-hidden="true" />
            <SunIcon className="dark:hidden" aria-hidden="true" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>切换主题</TooltipContent>
      </Tooltip>
    </>
  )
}

export default ThemeSwitch
