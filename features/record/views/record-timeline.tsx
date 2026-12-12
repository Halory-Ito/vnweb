'use client'

import { useAtom } from 'jotai'
import { atomWithStorage } from 'jotai/utils'
import { Loader2Icon } from 'lucide-react'

import { RecordTimelineControls } from '../components/record-timeline-controls'
import { RecordTimelineDay } from '../components/record-timeline-day'
import { RecordTimelineFilters } from '../components/record-timeline-filters'
import { useRecordActivity } from '../hooks/use-record-activity'
import { useTimelineBackground } from '../hooks/use-timeline-background'
import { useTimelineDays } from '../hooks/use-timeline-days'
import { useTimelineOrientation } from '../hooks/use-timeline-orientation'
import { Button } from '@/components/ui/button'
import { Empty, EmptyContent, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { useStatusColors } from '@/features/appearance'
import { cn } from '@/lib/utils'

const showCoversAtom = atomWithStorage('vnweb.record.timeline.show-covers', false)

export default function RecordTimeline() {
  const {
    days: allDays,
    data,
    isPending,
    isError,
    refetch,
    kind,
    setKind,
    keyword,
    setKeyword,
    cancelPendingKeyword,
    isFiltered,
    filterKey,
  } = useRecordActivity()
  const [showCovers, setShowCovers] = useAtom(showCoversAtom)
  const statusColors = useStatusColors()
  const {
    orientation,
    changeOrientation,
    viewportRef,
    handleViewportKeyDown,
    scrollByDay,
    scrollEdges,
  } = useTimelineOrientation(allDays.length > 0, filterKey)
  const horizontal = orientation === 'horizontal'
  const days = useTimelineDays(allDays, filterKey, horizontal, viewportRef)
  const { backgroundMode, changeBackgroundMode } = useTimelineBackground({
    viewportRef,
    horizontal,
    days,
    games: data?.games,
    filterKey,
  })

  return (
    <section
      data-record-timeline=""
      aria-labelledby="record-timeline-title"
      className="@container/timeline flex min-h-0 min-w-0 flex-1 flex-col gap-3 pt-1"
    >
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <h1 id="record-timeline-title" className="text-lg font-semibold sm:text-xl">
            游玩时间线
          </h1>
          <RecordTimelineFilters
            kind={kind}
            onKindChange={setKind}
            keyword={keyword}
            onKeywordChange={setKeyword}
            onKeywordCompositionStart={cancelPendingKeyword}
            isFiltered={isFiltered}
          />
        </div>
        <RecordTimelineControls
          orientation={orientation}
          onOrientationChange={changeOrientation}
          showCovers={showCovers}
          onShowCoversChange={setShowCovers}
          backgroundMode={backgroundMode}
          onBackgroundModeChange={changeBackgroundMode}
          scrollEdges={scrollEdges}
          onScrollByDay={scrollByDay}
        />
      </div>

      {!horizontal && days.length > 0 ? (
        <div className="text-muted-foreground mx-auto hidden w-full max-w-6xl shrink-0 grid-cols-[minmax(0,1fr)_2.5rem_minmax(0,1fr)] px-2 text-sm @min-[960px]/timeline:grid">
          <span className="justify-self-end">游玩记录</span>
          <span className="col-start-3">状态与入库</span>
        </div>
      ) : null}

      {!data || days.length === 0 ? (
        <Empty aria-busy={isPending} aria-live="polite" showArtwork={false} className="min-h-52">
          <EmptyHeader>
            <EmptyTitle className="inline-flex items-center gap-2">
              {isPending ? (
                <>
                  <Loader2Icon className="size-4 motion-safe:animate-spin" />
                  <span className="sr-only">正在加载时间线</span>
                </>
              ) : isError ? (
                '时间线加载失败'
              ) : isFiltered ? (
                '没有符合筛选条件的记录'
              ) : (
                '暂无时间线记录'
              )}
            </EmptyTitle>
          </EmptyHeader>
          {isError ? (
            <EmptyContent>
              <Button variant="outline" size="sm" onClick={() => void refetch()}>
                重试
              </Button>
            </EmptyContent>
          ) : null}
        </Empty>
      ) : (
        <div
          ref={viewportRef}
          tabIndex={0}
          role="region"
          aria-label={horizontal ? '水平游玩时间线' : '垂直游玩时间线'}
          onKeyDown={handleViewportKeyDown}
          className={cn(
            'enter-list focus-visible:ring-ring min-h-0 min-w-0 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-inset',
            horizontal
              ? 'flex flex-1 overflow-x-auto overflow-y-hidden overscroll-x-contain'
              : 'overflow-x-hidden overflow-y-auto',
          )}
        >
          <ol
            className={cn(
              'py-1',
              horizontal
                ? 'flex w-max max-w-none shrink-0'
                : 'relative w-full max-w-3xl pr-2 @min-[960px]/timeline:mx-auto @min-[960px]/timeline:max-w-6xl @min-[960px]/timeline:px-2 @min-[960px]/timeline:before:bg-primary/35 @min-[960px]/timeline:before:absolute @min-[960px]/timeline:before:top-8 @min-[960px]/timeline:before:bottom-3 @min-[960px]/timeline:before:left-1/2 @min-[960px]/timeline:before:w-px',
            )}
          >
            {days.map((day, index) => (
              <RecordTimelineDay
                key={day.date}
                {...day}
                games={data.games}
                horizontal={horizontal}
                isLast={index === days.length - 1}
                showCovers={showCovers}
                statusColors={statusColors}
              />
            ))}
          </ol>
        </div>
      )}
    </section>
  )
}
