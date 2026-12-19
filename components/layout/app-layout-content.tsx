'use client'

import { useSetAtom } from 'jotai'
import dynamic from 'next/dynamic'
import { usePathname } from 'next/navigation'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'

import { AppHeaderActions } from './app-header'
import AppSideBar from './app-sidebar'
import LayoutEdgeHandle from './layout-edge-handle'
import MobileNav from './mobile-nav'
import WindowControls from './window-controls'
import { DetailSkeleton } from '@/components/ui/loading'
import { OPEN_AGENT_EVENT } from '@/features/command-palette'
import { useDesktopWindow } from '@/hooks/use-desktop-window'
import { mobileNavOpenAtom } from '@/hooks/use-header-dropdown-menu'
import { useLayoutEdgeDrag } from '@/hooks/use-layout-edge-drag'
import { useLayoutVisibility } from '@/hooks/use-layout-visibility'
import { cn } from '@/lib/utils'

const AgentDrawer = dynamic(() => import('@/features/agent').then((mod) => mod.AgentDrawer), {
  loading: () => (
    <div className="bg-background fixed inset-y-0 right-0 z-50 w-full max-w-md p-6">
      <DetailSkeleton />
    </div>
  ),
})

export default function AppLayoutContent({ children }: { children: ReactNode }) {
  const awards = usePathname() === '/record/fun/awards'
  const { sidebarHidden, setSidebarHidden, headerHidden, setHeaderHidden } = useLayoutVisibility()
  const desktopWindow = useDesktopWindow()
  const sidebarRef = useRef<HTMLDivElement>(null)
  const headerRef = useRef<HTMLElement>(null)
  const setMobileNavOpen = useSetAtom(mobileNavOpenAtom)
  const [agentOpen, setAgentOpen] = useState<boolean | null>(null)
  const handleOpenAgent = useCallback(() => setAgentOpen(true), [])
  useEffect(() => {
    const onOpenAgent = () => setAgentOpen(true)
    window.addEventListener(OPEN_AGENT_EVENT, onOpenAgent)
    return () => window.removeEventListener(OPEN_AGENT_EVENT, onOpenAgent)
  }, [])
  const sidebarDrag = useLayoutEdgeDrag('left', sidebarHidden, sidebarRef, setSidebarHidden)
  const headerDrag = useLayoutEdgeDrag('top', headerHidden, headerRef, setHeaderHidden)
  const mobileNavDrag = useLayoutEdgeDrag('left', true, null, () => {
    setSidebarHidden(false)
    setMobileNavOpen(true)
  })

  return (
    <>
      <div className="relative z-20 flex h-full w-full overflow-hidden">
        <div
          ref={sidebarRef}
          data-app-sidebar=""
          inert={sidebarHidden}
          className={cn('relative hidden shrink-0', !awards && !sidebarHidden && 'md:block')}
        >
          <AppSideBar />
          {sidebarHidden ? null : (
            <LayoutEdgeHandle side="left" hidden={false} handlers={sidebarDrag} />
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <header
            ref={headerRef}
            data-app-header=""
            inert={headerHidden}
            onMouseDown={desktopWindow.handleHeaderMouseDown}
            className={cn(
              'relative w-full shrink-0 flex-wrap items-center gap-x-3 gap-y-3 border-b p-3 md:flex-nowrap md:gap-4 md:p-4',
              headerHidden || awards ? 'hidden' : 'flex',
              desktopWindow.showCustomControls && 'select-none',
            )}
          >
            <AppHeaderActions
              mobileNav={<MobileNav showTrigger={!sidebarHidden} />}
              onOpenAgent={handleOpenAgent}
              windowControls={
                desktopWindow.showCustomControls ? (
                  <WindowControls
                    isMaximized={desktopWindow.isMaximized}
                    onMinimize={desktopWindow.minimize}
                    onToggleMaximize={() => void desktopWindow.toggleMaximize()}
                    onClose={desktopWindow.close}
                  />
                ) : null
              }
            />
            {headerHidden ? null : (
              <LayoutEdgeHandle side="top" hidden={false} handlers={headerDrag} />
            )}
          </header>
          {awards && desktopWindow.showCustomControls && (
            <div className="absolute top-3 right-5 z-10 text-white">
              <WindowControls
                isMaximized={desktopWindow.isMaximized}
                onMinimize={desktopWindow.minimize}
                onToggleMaximize={desktopWindow.toggleMaximize}
                onClose={desktopWindow.close}
              />
            </div>
          )}
          <div className="[container-type:size] min-h-0 flex-1 overflow-hidden">{children}</div>
        </div>
        {!awards && sidebarHidden ? (
          <LayoutEdgeHandle side="left" hidden handlers={sidebarDrag} className="hidden md:grid" />
        ) : null}
        {!awards && (sidebarHidden || headerHidden) ? (
          <LayoutEdgeHandle
            side="left"
            hidden
            handlers={mobileNavDrag}
            className="md:hidden"
            label="打开站点导航"
          />
        ) : null}
        {!awards && headerHidden ? (
          <LayoutEdgeHandle side="top" hidden handlers={headerDrag} />
        ) : null}
      </div>

      {agentOpen !== null && <AgentDrawer open={agentOpen} onOpenChange={setAgentOpen} />}
    </>
  )
}
