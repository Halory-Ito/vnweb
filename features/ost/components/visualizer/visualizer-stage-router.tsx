'use client'

import { Disc3 } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'

import { getImmersiveTheme, type ImmersiveThemeId } from '../../lib/immersive-themes'
import { BackdropStage } from './backdrop-stage'
import { CadenzaStage } from './cadenza-stage'
import { CappellaStage } from './cappella-stage'
import { CladdaghStage } from './claddagh-stage'
import { ClassicStage } from './classic-stage'
import { DioramaStage } from './diorama-stage'
import { FumeStage } from './fume-stage'
import { HanabiStage } from './hanabi-stage'
import { LumiereStage } from './lumiere-stage'
import { MachiStage } from './machi-stage'
import { MetaphorStage } from './metaphor-stage'
import { MonetStage } from './monet-stage'
import { NebbiaStage } from './nebbia-stage'
import { PartitaStage } from './partita-stage'
import { PendoloStage } from './pendolo-stage'
import { SonnetStage } from './sonnet-stage'
import { StillStage } from './still-stage'
import { TemperaStage } from './tempera-stage'
import { TiltStage } from './tilt-stage'
import { TuneStage } from './tune-stage'
import { Spinner } from '@/components/ui/spinner'
import { cn } from '@/lib/utils'

import type { PlayerFormId } from '../../lib/player-forms'
import type { VisualizerStageProps } from './types'

type VisualizerStageRouterProps = {
  theme: ImmersiveThemeId
  stageProps: VisualizerStageProps
  form: PlayerFormId
  loadingLyrics: boolean
  fallbackText?: string
}

function renderThemeStage(theme: ImmersiveThemeId, props: VisualizerStageProps) {
  switch (theme) {
    case 'tune':
      return <TuneStage {...props} />
    case 'sonnet':
      return <SonnetStage {...props} />
    case 'tempera':
      return <TemperaStage {...props} />
    case 'lumiere':
      return <LumiereStage {...props} />
    case 'hanabi':
      return <HanabiStage {...props} />
    case 'machi':
      return <MachiStage {...props} />
    case 'nebbia':
      return <NebbiaStage {...props} />
    case 'metaphor':
      return <MetaphorStage {...props} />
    case 'classic':
      return <ClassicStage {...props} />
    case 'cadenza':
      return <CadenzaStage {...props} />
    case 'partita':
      return <PartitaStage {...props} />
    case 'fume':
      return <FumeStage {...props} />
    case 'tilt':
      return <TiltStage {...props} />
    case 'claddagh':
      return <CladdaghStage {...props} />
    case 'monet':
      return <MonetStage {...props} />
    case 'pendolo':
      return <PendoloStage {...props} />
    case 'cappella':
      return <CappellaStage {...props} />
    case 'diorama':
      return <DioramaStage {...props} />
    case 'still':
      return <StillStage {...props} />
    case 'backdrop':
      return <BackdropStage {...props} />
  }
}

export function VisualizerStageRouter({
  theme,
  stageProps,
  form,
  loadingLyrics,
  fallbackText,
}: VisualizerStageRouterProps) {
  const isLiquid = form === 'liquid-glass'
  const isDarkStage = Boolean(getImmersiveTheme(theme).darkStage)

  if (stageProps.cues.length === 0) {
    return (
      <div
        className={cn(
          'flex flex-col items-center gap-5 text-center',
          isDarkStage && 'text-slate-100',
        )}
      >
        <div
          className={cn(
            'bg-muted/50 size-36 overflow-hidden sm:size-44',
            isLiquid
              ? 'ost-liquid-artwork rounded-[28px]'
              : 'border-foreground/10 rounded-2xl border shadow-2xl',
          )}
        >
          {stageProps.album?.cover ? (
            <img
              src={stageProps.album.cover}
              alt={stageProps.songName}
              className="size-full object-cover"
            />
          ) : (
            <div className="text-muted-foreground flex size-full items-center justify-center">
              <Disc3 className="size-12 opacity-40" aria-hidden="true" />
            </div>
          )}
        </div>
        <div className="space-y-1.5">
          <h2 className="text-2xl font-bold tracking-tight sm:text-4xl">{stageProps.songName}</h2>
          <p
            className={cn(
              'text-sm sm:text-base',
              isDarkStage ? 'text-slate-300' : 'text-muted-foreground',
            )}
          >
            {loadingLyrics ? (
              <Spinner className="mx-auto" aria-label="加载歌词中" />
            ) : (
              fallbackText || '纯音乐，请欣赏'
            )}
          </p>
        </div>
      </div>
    )
  }

  // Folia softFocus 过渡：旧样式轻微放大虚化退出，新样式 60ms 后同步从柔焦落定，无空白断层
  return (
    <div className="relative flex w-full items-center justify-center">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={theme}
          initial={theme === 'still' ? false : { opacity: 0, filter: 'blur(8px)', scale: 1.02 }}
          animate={{
            opacity: 1,
            filter: 'blur(0px)',
            scale: 1,
            transition: { duration: 0.48, delay: 0.06, ease: [0.16, 1, 0.3, 1] },
          }}
          exit={
            theme === 'still'
              ? undefined
              : {
                  opacity: 0,
                  filter: 'blur(8px)',
                  scale: 1.02,
                  transition: { duration: 0.34, ease: [0.4, 0, 1, 1] },
                }
          }
          className="flex w-full items-center justify-center"
        >
          {renderThemeStage(theme, stageProps)}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
