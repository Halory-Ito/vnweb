import { Suspense } from 'react'

import {
  HYBRID_PANEL_LAYOUT,
  useGameLibraryPanelLayout,
} from '../hooks/use-game-library-panel-layout'
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable'
import { LibraryCategoryNavigation, LibraryCategorySkeleton } from '@/features/home'
import { cn } from '@/lib/utils'

import type { ReactNode } from 'react'

const defaultLayout = {
  [HYBRID_PANEL_LAYOUT.sidebarId]: 22,
  [HYBRID_PANEL_LAYOUT.contentId]: 78,
}

export default function HybridGameLibraryLayout({
  children,
  isMobile,
}: {
  children: ReactNode
  isMobile: boolean
}) {
  const { groupRef, onLayoutChanged } = useGameLibraryPanelLayout(!isMobile, HYBRID_PANEL_LAYOUT)
  const categories = (
    <Suspense fallback={<LibraryCategorySkeleton />}>
      <LibraryCategoryNavigation />
    </Suspense>
  )

  return (
    <div
      className={cn(
        'grid h-full min-h-0 min-w-0',
        isMobile ? 'grid-rows-[auto_minmax(0,1fr)]' : 'grid-rows-[minmax(0,1fr)]',
      )}
    >
      {isMobile ? <aside className="min-w-0 border-b">{categories}</aside> : null}
      <ResizablePanelGroup
        data-library-panels=""
        defaultLayout={isMobile ? undefined : defaultLayout}
        groupRef={groupRef}
        onLayoutChanged={onLayoutChanged}
        orientation="horizontal"
        disabled={isMobile}
        className={cn('min-w-0 overflow-hidden', isMobile && 'touch-auto!')}
      >
        {isMobile ? null : (
          <>
            <ResizablePanel
              key={HYBRID_PANEL_LAYOUT.sidebarId}
              id={HYBRID_PANEL_LAYOUT.sidebarId}
              defaultSize="22%"
              minSize="0%"
              collapsible
              collapsedSize="0%"
              className="h-full min-w-0 overflow-x-hidden"
            >
              <aside className="h-full min-w-0 overflow-x-hidden overflow-y-auto">
                {categories}
              </aside>
            </ResizablePanel>
            <ResizableHandle key="library-handle" aria-label="调整游戏库面板宽度" />
          </>
        )}
        <ResizablePanel
          key={HYBRID_PANEL_LAYOUT.contentId}
          id={HYBRID_PANEL_LAYOUT.contentId}
          className={cn('h-full min-w-0 overflow-hidden', isMobile && 'touch-auto!')}
        >
          <div className="[container-type:size] h-full min-h-0 min-w-0 overflow-x-hidden overflow-y-auto">
            {children}
          </div>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  )
}
