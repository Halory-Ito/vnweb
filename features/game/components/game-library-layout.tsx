'use client'

import { useAtomValue } from 'jotai'
import { LayoutGroup } from 'motion/react'
import { useSelectedLayoutSegment } from 'next/navigation'

import {
  LIST_PANEL_LAYOUT,
  useGameLibraryPanelLayout,
} from '../hooks/use-game-library-panel-layout'
import GameSidebar from './game-sidebar'
import HybridGameLibraryLayout from './hybrid-game-library-layout'
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable'
import { useIsMobile } from '@/hooks/use-mobile'
import { gameLibraryLayoutAtom } from '@/lib/settings/game-library-layout'
import { cn } from '@/lib/utils'

export default function GameLibraryLayout({ children }: { children: React.ReactNode }) {
  const layout = useAtomValue(gameLibraryLayoutAtom)
  const section = useSelectedLayoutSegment()
  const isMobile = useIsMobile()
  const showSidebar = layout === 'mixed' && section !== 'home' && !isMobile
  const { groupRef, onLayoutChanged } = useGameLibraryPanelLayout(showSidebar, LIST_PANEL_LAYOUT)

  if (layout === 'hybrid') {
    return (
      <LayoutGroup id="game-shared-layout">
        <HybridGameLibraryLayout isMobile={isMobile}>{children}</HybridGameLibraryLayout>
      </LayoutGroup>
    )
  }

  return (
    <LayoutGroup id="game-shared-layout">
      <div className="h-full w-full min-w-0">
        <ResizablePanelGroup
          groupRef={groupRef}
          onLayoutChanged={onLayoutChanged}
          orientation="horizontal"
          disabled={!showSidebar}
          className={cn('w-full min-w-0 overflow-hidden', !showSidebar && 'touch-auto!')}
        >
          {showSidebar ? (
            <>
              <ResizablePanel
                key={LIST_PANEL_LAYOUT.sidebarId}
                id={LIST_PANEL_LAYOUT.sidebarId}
                className="h-full min-w-0 overflow-x-hidden"
                defaultSize="16%"
              >
                <div className="game-info-enter-sidebar h-full min-w-0">
                  <GameSidebar />
                </div>
              </ResizablePanel>
              <ResizableHandle
                key="game-sidebar-handle"
                aria-label="调整游戏库面板宽度"
                className="h-full"
              />
            </>
          ) : null}
          <ResizablePanel
            key={LIST_PANEL_LAYOUT.contentId}
            id={LIST_PANEL_LAYOUT.contentId}
            className={cn('h-full min-w-0 overflow-x-hidden', !showSidebar && 'touch-auto!')}
          >
            {children}
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
    </LayoutGroup>
  )
}
