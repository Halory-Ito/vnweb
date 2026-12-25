'use client'

import { useAtomValue } from 'jotai'
import { CheckIcon } from 'lucide-react'
import Link from 'next/link'
import { memo, useState } from 'react'

import { useGameCardLaunch } from '../hooks/use-game-card-launch'
import { useGameCardTransition } from '../hooks/use-game-card-transition'
import GameCardCover from './game-card-cover'
import GameCardTitle from './game-card-title'
import GameExePathDialog from './game-exe-path-dialog'
import { gameCardRadiusAtom, gameCardTitleHiddenAtom } from '@/lib/settings/game-card-appearance'

function GameCard(props: GameCardProps) {
  const { gameHref, launch, isLaunching, exePathDialog } = useGameCardLaunch(props.id, props.href)
  const titleHidden = useAtomValue(gameCardTitleHiddenAtom)
  const radius = useAtomValue(gameCardRadiusAtom)
  const {
    sharedLayoutId,
    isReturningTransition,
    isDetailLink,
    prefetchDetail,
    scheduleDetail,
    cancelPrefetch,
    prefetchDetailData,
    activateTransition,
  } = useGameCardTransition({
    id: props.id,
    gameHref,
    cover: props.cover,
    title: props.title,
    borderRadius: radius,
    layoutScope: props.layoutScope,
  })
  const [interacted, setInteracted] = useState(false)
  const showSelection = Boolean(props.showSelection)
  const isSelected = Boolean(props.isSelected)
  const selectionMode = Boolean(props.selectionMode)
  const modifierSelectEnabled = Boolean(props.modifierSelectEnabled)
  const mountMotion = Boolean(sharedLayoutId) && (interacted || isReturningTransition)

  const handleLaunchAndOpen = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault()
    event.stopPropagation()
    if (!selectionMode) {
      activateTransition()
      launch()
    }
  }

  const handleCardClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (modifierSelectEnabled && props.onToggleSelect && (event.ctrlKey || event.metaKey)) {
      event.preventDefault()
      props.onToggleSelect(props.id)
      return
    }
    if (!showSelection || !selectionMode || !props.onToggleSelect) {
      activateTransition()
      return
    }
    event.preventDefault()
    props.onToggleSelect(props.id)
  }

  const handleToggleSelect = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault()
    event.stopPropagation()
    props.onToggleSelect?.(props.id)
  }

  return (
    <>
      <Link
        href={gameHref}
        prefetch={isDetailLink ? false : undefined}
        aria-label={titleHidden ? props.title : undefined}
        className="group relative flex w-full flex-col items-center p-1 motion-safe:transition-transform motion-safe:duration-150 motion-safe:ease-out motion-safe:active:scale-[0.98]"
        onMouseEnter={() => {
          setInteracted(true)
          scheduleDetail()
        }}
        onMouseLeave={() => {
          setInteracted(false)
          cancelPrefetch()
        }}
        onPointerDown={() => setInteracted(true)}
        onFocus={() => {
          setInteracted(true)
          prefetchDetail()
        }}
        onClick={handleCardClick}
        onNavigate={prefetchDetailData}
      >
        {showSelection ? (
          <button
            type="button"
            className={`bg-background/60 absolute top-4 left-4 z-20 flex size-7 items-center justify-center rounded-full border-2 transition-all ${
              isSelected
                ? 'border-primary bg-primary text-primary-foreground scale-100 opacity-100'
                : '[@media(hover:hover)_and_(pointer:fine)]:[.group:not(:hover)_&:not(:focus-visible)]:opacity-0'
            }`}
            onClick={handleToggleSelect}
            aria-label={isSelected ? '取消选择' : '选择'}
          >
            {isSelected ? <CheckIcon className="size-4" /> : null}
          </button>
        ) : null}

        <GameCardCover
          cover={props.cover}
          title={props.title}
          radius={radius}
          coverPriority={props.coverPriority}
          hasHref={Boolean(props.href)}
          selectionMode={selectionMode}
          interacted={interacted}
          isLaunching={isLaunching}
          showPlayInfo={props.showPlayInfo !== false}
          playTime={props.playTime}
          lastRunAt={props.lastRunAt}
          mountMotion={mountMotion}
          sharedLayoutId={sharedLayoutId}
          onLaunch={handleLaunchAndOpen}
        />

        {!titleHidden && <GameCardTitle title={props.title} status={props.status} />}
      </Link>

      {exePathDialog.open ? (
        <GameExePathDialog
          {...exePathDialog}
          onConfirm={() => {
            if (!selectionMode) exePathDialog.onConfirm()
          }}
        />
      ) : null}
    </>
  )
}

export default memo(GameCard)
