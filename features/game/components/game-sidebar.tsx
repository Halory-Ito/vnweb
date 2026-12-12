'use client'

import { usePathname } from 'next/navigation'
import { memo, useEffect, useState } from 'react'

import { useGameSidebar } from '../hooks/use-game-sidebar'
import GameHeaderControls from './game-header-controls'
import { GameSidebarItem } from './game-sidebar-item'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'
import { LoadingRows } from '@/components/ui/loading'
import { SkeletonTransition } from '@/components/ui/skeleton-transition'
import { LibraryCategoryIcon } from '@/features/home'
import { LibraryFolderContextMenu } from '@/features/home'
import { LibraryFolderLogoDialog } from '@/features/home'
import { useLibraryFolderLogos } from '@/features/home'

type GameSidebarContentProps = ReturnType<typeof useGameSidebar> & {
  onCreateCollection?: () => void
}

export function GameSidebarContent(props: GameSidebarContentProps) {
  const pathname = usePathname()
  const [, section, subsection, gameId] = pathname.split('/')
  const activeGameId = section === 'game' && subsection === 'info' ? gameId : undefined

  return (
    <SkeletonTransition loading={props.isPending} hasEntrance>
      {props.isPending ? (
        <LoadingRows className="p-3" count={8} />
      ) : (
        <GameSidebarGroups {...props} activeGameId={activeGameId} />
      )}
    </SkeletonTransition>
  )
}

const GameSidebarGroups = memo(function GameSidebarGroups({
  activeGameId,
  data,
  isError,
  refetch,
  onCreateCollection,
}: GameSidebarContentProps & { activeGameId?: string }) {
  const [ctrlPressed, setCtrlPressed] = useState(false)
  const [logoFolderHref, setLogoFolderHref] = useState<string>()
  const items = data?.items ?? []
  const logos = useLibraryFolderLogos(items.some(({ logoTarget }) => Boolean(logoTarget)))
  const logoFolder = items.find(
    ({ logoTarget }) => logoTarget && logoTarget.href === logoFolderHref,
  )

  useEffect(() => {
    const syncModifierState = (event: KeyboardEvent) => {
      setCtrlPressed(event.ctrlKey || event.metaKey)
    }

    const handleWindowBlur = () => {
      setCtrlPressed(false)
    }

    window.addEventListener('keydown', syncModifierState)
    window.addEventListener('keyup', syncModifierState)
    window.addEventListener('blur', handleWindowBlur)

    return () => {
      window.removeEventListener('keydown', syncModifierState)
      window.removeEventListener('keyup', syncModifierState)
      window.removeEventListener('blur', handleWindowBlur)
    }
  }, [])

  if (isError)
    return (
      <Button className="m-3" variant="outline" onClick={() => void refetch()}>
        重试加载游戏
      </Button>
    )
  if (!items.length || (data?.mode === 'search' && !items[0]?.items.length)) {
    return <p className="text-muted-foreground p-3 text-sm">没有符合条件的游戏</p>
  }

  return (
    <Accordion
      key={data?.mode}
      type="multiple"
      defaultValue={data?.mode === 'search' ? ['search-results'] : undefined}
      className="enter-list w-full min-w-0 overflow-x-hidden p-2"
    >
      {items.map((item) => {
        const href = item.logoTarget?.href
        const logo = href ? logos?.[href] : undefined
        const trigger = (
          <AccordionTrigger className="min-w-0 cursor-pointer p-2 font-bold hover:no-underline">
            <span className="flex min-w-0 items-center gap-2">
              {href ? <LibraryCategoryIcon key={logo} logo={logo} /> : null}
              <span className="truncate">{`${item.title} (${item.items.length})`}</span>
            </span>
          </AccordionTrigger>
        )

        return (
          <AccordionItem key={item.id} value={item.id} className="min-w-0 border-none">
            {href || onCreateCollection ? (
              <LibraryFolderContextMenu
                onEdit={href ? () => setLogoFolderHref(href) : undefined}
                onCreate={onCreateCollection}
              >
                {trigger}
              </LibraryFolderContextMenu>
            ) : (
              trigger
            )}
            <AccordionContent className="min-w-0 space-y-2 p-2">
              {item.items.map((subItem) => (
                <GameSidebarItem
                  key={subItem.id}
                  {...subItem}
                  isActive={subItem.id === activeGameId}
                  ctrlPressed={ctrlPressed}
                />
              ))}
            </AccordionContent>
          </AccordionItem>
        )
      })}
      {logoFolder?.logoTarget ? (
        <LibraryFolderLogoDialog
          key={logoFolder.logoTarget.href}
          href={logoFolder.logoTarget.href}
          title={logoFolder.title}
          source={logos?.[logoFolder.logoTarget.href]}
          localOnly={logoFolder.logoTarget.localOnly}
          onClose={() => setLogoFolderHref(undefined)}
        />
      ) : null}
    </Accordion>
  )
})

export default function GameSidebar() {
  const query = useGameSidebar()
  return (
    <div className="flex h-full min-w-0 flex-col">
      <div className="shrink-0 px-2 pt-2">
        <GameHeaderControls />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <GameSidebarContent {...query} />
      </div>
    </div>
  )
}
