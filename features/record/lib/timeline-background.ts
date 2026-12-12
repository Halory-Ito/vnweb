import type { TimelineSeason } from '@/lib/settings/background-settings'
import type { RecordActivity } from '@/types'

const DAY_SELECTOR = '[data-activity-date]'
const DAY_EVENTS_SELECTOR = '[data-activity-events]'
const EVENT_GAME_SELECTOR = '[data-activity-game-id]'
const nearby = new WeakMap<HTMLElement, Set<HTMLElement>>()

export function observeTimelineDays(viewport: HTMLElement, update: () => void) {
  if (typeof IntersectionObserver === 'undefined') return () => {}
  const visible = new Set<HTMLElement>()
  nearby.set(viewport, visible)
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const node = entry.target as HTMLElement
        if (entry.isIntersecting) visible.add(node)
        else visible.delete(node)
      }
      update()
    },
    { root: viewport, rootMargin: '200px' },
  )
  for (const day of viewport.querySelectorAll<HTMLElement>(DAY_SELECTOR)) observer.observe(day)
  return () => {
    observer.disconnect()
    nearby.delete(viewport)
  }
}
function nearbyDays(viewport: HTMLElement) {
  const days = nearby.get(viewport)
  return days?.size
    ? Array.from(days)
    : Array.from(viewport.querySelectorAll<HTMLElement>(DAY_SELECTOR))
}

const SAME_BAND_TOLERANCE = 8

export function getSeasonFromDate(date: string): TimelineSeason | null {
  const month = Number(date.slice(5, 7))
  if (!Number.isInteger(month) || month < 1 || month > 12) return null
  if (month >= 3 && month <= 5) return 'spring'
  if (month >= 6 && month <= 8) return 'summer'
  if (month >= 9 && month <= 11) return 'autumn'
  return 'winter'
}

function getScrollAnchor(start: number, size: number, scrollPos: number, maxScroll: number) {
  const edgeInset = Math.min(24, size * 0.15)
  const progress = maxScroll > 0 ? Math.min(1, Math.max(0, scrollPos / maxScroll)) : 0
  return start + edgeInset + progress * Math.max(0, size - edgeInset * 2)
}

function getDistanceToAnchor(start: number, end: number, anchor: number) {
  if (start <= anchor && end >= anchor) return 0
  return end < anchor ? anchor - end : start - anchor
}

function findClosestElement(
  elements: HTMLElement[],
  bounds: DOMRect,
  anchor: number,
  horizontal: boolean,
): HTMLElement | null {
  let bestVisible: HTMLElement | null = null
  let bestVisibleDistance = Number.POSITIVE_INFINITY
  let bestFallback: HTMLElement | null = null
  let bestFallbackDistance = Number.POSITIVE_INFINITY

  for (const element of elements) {
    const rect = element.getBoundingClientRect()
    const elStart = horizontal ? rect.left : rect.top
    const elEnd = horizontal ? rect.right : rect.bottom
    const distance = getDistanceToAnchor(elStart, elEnd, anchor)

    if (distance < bestFallbackDistance) {
      bestFallbackDistance = distance
      bestFallback = element
    }

    const isVisible = horizontal
      ? rect.right > bounds.left && rect.left < bounds.right
      : rect.bottom > bounds.top && rect.top < bounds.bottom
    if (isVisible && distance < bestVisibleDistance) {
      bestVisibleDistance = distance
      bestVisible = element
    }
  }

  return bestVisible ?? bestFallback
}

function getGameBgFromElement(element: HTMLElement, games: RecordActivity['games']): string {
  const gameId = Number(element.dataset.activityGameId)
  if (!Number.isFinite(gameId)) return ''
  return games[gameId]?.bg?.trim() ?? ''
}

function resolveGameBgFromVerticalList(
  container: HTMLElement,
  games: RecordActivity['games'],
  fallbackToAnyInContainer: boolean,
): string {
  const events = nearby.has(container)
    ? nearbyDays(container).flatMap((day) =>
        Array.from(day.querySelectorAll<HTMLElement>(EVENT_GAME_SELECTOR)),
      )
    : container.querySelectorAll<HTMLElement>(EVENT_GAME_SELECTOR)
  if (events.length === 0) return ''

  const bounds = container.getBoundingClientRect()
  const maxScroll = container.scrollHeight - container.clientHeight
  const anchor = getScrollAnchor(bounds.top, bounds.height, container.scrollTop, maxScroll)

  const candidates: Array<{ element: HTMLElement; distance: number; visible: boolean }> = []
  for (const element of events) {
    const rect = element.getBoundingClientRect()
    const visible = rect.bottom > bounds.top && rect.top < bounds.bottom
    const distance = getDistanceToAnchor(rect.top, rect.bottom, anchor)
    candidates.push({ element, distance, visible })
  }

  const visibleCandidates = candidates.filter((item) => item.visible)
  const pool = visibleCandidates.length > 0 ? visibleCandidates : candidates
  pool.sort((a, b) => a.distance - b.distance)

  const closest = pool[0]
  if (!closest) return ''

  const bandEnd = closest.distance + SAME_BAND_TOLERANCE
  for (const item of pool) {
    if (item.distance > bandEnd) break
    const bg = getGameBgFromElement(item.element, games)
    if (bg) return bg
  }

  if (fallbackToAnyInContainer) {
    for (const item of pool) {
      const bg = getGameBgFromElement(item.element, games)
      if (bg) return bg
    }
  }

  return ''
}

export function resolveActiveSeasonFromViewport(
  viewport: HTMLDivElement,
  horizontal: boolean,
  fallbackDate?: string,
): TimelineSeason | null {
  const days = nearbyDays(viewport)
  if (days.length === 0) return fallbackDate ? getSeasonFromDate(fallbackDate) : null

  const bounds = viewport.getBoundingClientRect()
  const maxScroll = horizontal
    ? viewport.scrollWidth - viewport.clientWidth
    : viewport.scrollHeight - viewport.clientHeight
  const scrollPos = horizontal ? viewport.scrollLeft : viewport.scrollTop
  const anchor = getScrollAnchor(
    horizontal ? bounds.left : bounds.top,
    horizontal ? bounds.width : bounds.height,
    scrollPos,
    maxScroll,
  )

  const activeDay = findClosestElement(days, bounds, anchor, horizontal)
  const date = activeDay?.dataset.activityDate ?? fallbackDate
  return date ? getSeasonFromDate(date) : null
}

export function resolveActiveGameBgFromViewport(
  viewport: HTMLDivElement,
  horizontal: boolean,
  games: RecordActivity['games'],
  fallbackGameId?: number,
): string {
  if (horizontal) {
    const days = nearbyDays(viewport)
    if (days.length > 0) {
      const bounds = viewport.getBoundingClientRect()
      const maxScroll = viewport.scrollWidth - viewport.clientWidth
      const anchor = getScrollAnchor(bounds.left, bounds.width, viewport.scrollLeft, maxScroll)
      const activeDay = findClosestElement(days, bounds, anchor, true)
      if (activeDay) {
        const eventList = activeDay.querySelector<HTMLElement>(DAY_EVENTS_SELECTOR) ?? activeDay
        return resolveGameBgFromVerticalList(eventList, games, true)
      }
    }
  } else {
    const verticalBg = resolveGameBgFromVerticalList(viewport, games, false)
    if (verticalBg || viewport.querySelector(EVENT_GAME_SELECTOR)) {
      return verticalBg
    }
  }

  return fallbackGameId !== undefined ? (games[fallbackGameId]?.bg?.trim() ?? '') : ''
}
