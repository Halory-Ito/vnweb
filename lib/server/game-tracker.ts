import { and, eq, sql } from 'drizzle-orm'

import { GamePlayTable } from '@/db/schema'
import { finalizeGameSession } from '@/features/game/lib/game-session-utils'
import { db } from '@/lib/drizzle'
import {
  doesProcessSnapshotMatchTarget,
  isTargetForegroundActive,
  normalizeGameTrackingMode,
  resolveEffectiveTrackingTarget,
} from '@/lib/game-tracking'
import { readAppSettingsFromConfig } from '@/lib/server/app-settings-store'
import { ensureGameTrackingSchema } from '@/lib/server/game-tracking-schema'
import {
  captureWindowsActivitySnapshot,
  stopWindowsProcessInspector,
} from '@/lib/server/windows-process-inspector'

import type { GameTrackingMode } from '@/types/game'

const POLL_INTERVAL_MS = 2000
const STARTUP_GRACE_MS = 20_000
const EXIT_DEBOUNCE_MISSES = 2
const MAX_POLL_DELTA_MS = 10_000
const ACTIVE_TRACKER_FRESH_MS = 15_000
const SETTINGS_CACHE_TTL_MS = 2_000

export type AutoStopResult = {
  finalized: boolean
  elapsedSeconds: number
}

export type TrackedGameTickInfo = {
  activeSeconds: number
  isFocused: boolean
  trackActiveWindowOnly: boolean
}

export type StartGameTrackerInput = {
  gameId: number
  mode: GameTrackingMode
  target: string
  launchedPid?: number
  startedAtMs?: number
  initialActiveSeconds?: number
  onTick?: (info: TrackedGameTickInfo) => void
  onAutoStop?: (result: AutoStopResult) => void | Promise<void>
}

type TrackedGameSession = {
  gameId: number
  mode: GameTrackingMode
  target: string
  launchedPid: number
  startedAtMs: number
  hasSeenRunning: boolean
  lastSeenAtMs: number | null
  activeMs: number
  lastActiveTickAtMs: number | null
  isFocused: boolean
  trackActiveWindowOnly: boolean
  consecutiveMisses: number
  onTick?: (info: TrackedGameTickInfo) => void
  onAutoStop?: (result: AutoStopResult) => void | Promise<void>
}

type TrackerState = {
  sessions: Map<number, TrackedGameSession>
  timer: NodeJS.Timeout | null
  isPolling: boolean
  settingsCache: { value: boolean; expiresAt: number } | null
}

const globalForTracker = globalThis as typeof globalThis & {
  __vnwebGameTrackerState?: TrackerState
}

function getTrackerState(): TrackerState {
  if (!globalForTracker.__vnwebGameTrackerState) {
    globalForTracker.__vnwebGameTrackerState = {
      sessions: new Map<number, TrackedGameSession>(),
      timer: null,
      isPolling: false,
      settingsCache: null,
    }
  }
  return globalForTracker.__vnwebGameTrackerState
}

export function invalidateGameTrackerSettingsCache(): void {
  const state = globalForTracker.__vnwebGameTrackerState
  if (state) {
    state.settingsCache = null
  }
}

async function readTrackActiveWindowOnly(state: TrackerState): Promise<boolean> {
  const now = Date.now()
  if (state.settingsCache && now < state.settingsCache.expiresAt) {
    return state.settingsCache.value
  }

  try {
    const settings = await readAppSettingsFromConfig()
    const value = settings.trackActiveWindowOnly !== false
    state.settingsCache = { value, expiresAt: now + SETTINGS_CACHE_TTL_MS }
    return value
  } catch {
    return state.settingsCache?.value ?? true
  }
}

function computeLiveActiveMs(session: TrackedGameSession, now: number): number {
  if (!session.isFocused || session.lastActiveTickAtMs === null) {
    return session.activeMs
  }
  const pendingDelta = Math.max(0, Math.min(now - session.lastActiveTickAtMs, MAX_POLL_DELTA_MS))
  return session.activeMs + pendingDelta
}

export function getTrackedGameSnapshot(gameId: number): TrackedGameTickInfo | null {
  const state = globalForTracker.__vnwebGameTrackerState
  const session = state?.sessions.get(gameId)
  if (!session) return null

  const liveMs = computeLiveActiveMs(session, Date.now())
  return {
    activeSeconds: Math.floor(liveMs / 1000),
    isFocused: session.isFocused,
    trackActiveWindowOnly: session.trackActiveWindowOnly,
  }
}

function stopPollTimerIfIdle(state: TrackerState) {
  if (state.sessions.size > 0) {
    return
  }

  if (state.timer) {
    clearInterval(state.timer)
    state.timer = null
  }
  stopWindowsProcessInspector()
}

async function pollTrackedGames() {
  const state = getTrackerState()
  if (state.isPolling || state.sessions.size === 0) {
    return
  }

  state.isPolling = true
  try {
    const [snapshot, trackActiveWindowOnly] = await Promise.all([
      captureWindowsActivitySnapshot(),
      readTrackActiveWindowOnly(state),
    ])

    if (snapshot.processes.length === 0) {
      return
    }

    const now = Date.now()
    const entries = Array.from(state.sessions.entries())

    for (const [gameId, session] of entries) {
      const current = state.sessions.get(gameId)
      if (!current || current !== session) {
        continue
      }

      const targetParams = {
        mode: current.mode,
        target: current.target,
        launchedPid: current.launchedPid,
      }

      const matched = doesProcessSnapshotMatchTarget(snapshot.processes, targetParams)

      if (matched) {
        const isFocused = !trackActiveWindowOnly || isTargetForegroundActive(snapshot, targetParams)
        current.trackActiveWindowOnly = trackActiveWindowOnly

        if (isFocused) {
          if (current.lastActiveTickAtMs !== null) {
            const delta = Math.max(0, Math.min(now - current.lastActiveTickAtMs, MAX_POLL_DELTA_MS))
            current.activeMs += delta
          } else if (!current.hasSeenRunning) {
            const initialDelta = Math.max(0, Math.min(now - current.startedAtMs, MAX_POLL_DELTA_MS))
            current.activeMs += initialDelta
          }
          current.lastActiveTickAtMs = now
        } else {
          current.lastActiveTickAtMs = null
        }

        current.isFocused = isFocused
        current.hasSeenRunning = true
        current.lastSeenAtMs = now
        current.consecutiveMisses = 0

        const activeSeconds = Math.floor(current.activeMs / 1000)

        try {
          await db
            .update(GamePlayTable)
            .set({
              trackingLastSeenAt: new Date(now).toISOString(),
              trackingActiveSeconds: sql`max(coalesce(${GamePlayTable.trackingActiveSeconds}, 0), ${activeSeconds})`,
            })
            .where(
              and(
                eq(GamePlayTable.gameId, gameId),
                eq(GamePlayTable.isRunning, 1),
                eq(GamePlayTable.lastLaunchedAt, new Date(current.startedAtMs).toISOString()),
              ),
            )
        } catch (error) {
          console.error('[GameTracker] Could not save the playtime checkpoint:', error)
        }

        current.onTick?.({
          activeSeconds,
          isFocused,
          trackActiveWindowOnly,
        })
        continue
      }

      if (!current.hasSeenRunning && now - current.startedAtMs < STARTUP_GRACE_MS) {
        continue
      }

      current.consecutiveMisses += 1
      if (current.consecutiveMisses < EXIT_DEBOUNCE_MISSES) {
        continue
      }

      state.sessions.delete(gameId)
      stopPollTimerIfIdle(state)

      const endedAt = current.lastSeenAtMs ? new Date(current.lastSeenAtMs) : new Date()
      const finalActiveSeconds = Math.floor(current.activeMs / 1000)
      try {
        const result = await finalizeGameSession(gameId, {
          endedAt,
          activeSeconds: finalActiveSeconds,
        })
        await current.onAutoStop?.(result)
      } catch (error) {
        console.error(`[GameTracker] Auto finalize failed for game ${gameId}:`, error)
      }
    }
  } finally {
    state.isPolling = false
  }
}

export function startTrackingGame(input: StartGameTrackerInput): void {
  if (process.platform !== 'win32') {
    return
  }

  const target = input.target.trim()
  if (!Number.isInteger(input.gameId) || input.gameId <= 0 || !target) {
    return
  }

  const state = getTrackerState()
  const initialActiveSeconds = Math.max(0, Math.floor(input.initialActiveSeconds ?? 0))
  state.sessions.set(input.gameId, {
    gameId: input.gameId,
    mode: input.mode,
    target,
    launchedPid: input.launchedPid && input.launchedPid > 0 ? input.launchedPid : 0,
    startedAtMs: input.startedAtMs ?? Date.now(),
    hasSeenRunning: initialActiveSeconds > 0,
    lastSeenAtMs: initialActiveSeconds > 0 ? Date.now() : null,
    activeMs: initialActiveSeconds * 1000,
    lastActiveTickAtMs: null,
    isFocused: false,
    trackActiveWindowOnly: state.settingsCache?.value ?? true,
    consecutiveMisses: 0,
    onTick: input.onTick,
    onAutoStop: input.onAutoStop,
  })

  if (!state.timer) {
    state.timer = setInterval(() => {
      void pollTrackedGames()
    }, POLL_INTERVAL_MS)
  }

  void pollTrackedGames()
}

export function stopTrackingGame(gameId: number): void {
  const state = globalForTracker.__vnwebGameTrackerState
  if (!state) return
  state.sessions.delete(gameId)
  stopPollTimerIfIdle(state)
}

export function stopAllTracking(): void {
  const state = globalForTracker.__vnwebGameTrackerState
  if (!state) return
  state.sessions.clear()
  stopPollTimerIfIdle(state)
}

export async function resumeRunningGameTrackers(): Promise<void> {
  if (process.platform !== 'win32') {
    return
  }

  await ensureGameTrackingSchema()
  const runningRows = await db
    .select({
      gameId: GamePlayTable.gameId,
      exePath: GamePlayTable.exePath,
      pid: GamePlayTable.pid,
      lastLaunchedAt: GamePlayTable.lastLaunchedAt,
      trackingMode: GamePlayTable.trackingMode,
      trackingTarget: GamePlayTable.trackingTarget,
      trackingLastSeenAt: GamePlayTable.trackingLastSeenAt,
      trackingActiveSeconds: GamePlayTable.trackingActiveSeconds,
    })
    .from(GamePlayTable)
    .where(eq(GamePlayTable.isRunning, 1))

  if (!runningRows.length) return
  const [snapshot, trackActiveWindowOnly] = await Promise.all([
    captureWindowsActivitySnapshot(),
    readTrackActiveWindowOnly(getTrackerState()),
  ])
  const recoveredAt = new Date()

  for (const row of runningRows) {
    const mode = normalizeGameTrackingMode(row.trackingMode)
    const target = resolveEffectiveTrackingTarget(mode, row.exePath ?? '', row.trackingTarget ?? '')
    const start = Date.parse(row.lastLaunchedAt ?? '')
    const checkpoint = Date.parse(row.trackingLastSeenAt ?? '')
    const launchedPid = row.pid ?? 0
    if (getTrackerState().sessions.has(row.gameId)) continue

    const stillRunning =
      Boolean(target) &&
      doesProcessSnapshotMatchTarget(snapshot.processes, {
        mode,
        target,
        launchedPid,
      })

    const savedActiveSeconds = Math.max(0, Math.floor(row.trackingActiveSeconds ?? 0))
    const hasFreshCheckpoint =
      Number.isFinite(checkpoint) && recoveredAt.getTime() - checkpoint <= ACTIVE_TRACKER_FRESH_MS

    // 若检查点非常新鲜且进程仍在运行（如 CLI 正在活跃追踪），直接无损续接，不强行切段丢时长
    if (stillRunning && hasFreshCheckpoint && Number.isFinite(start)) {
      startTrackingGame({
        gameId: row.gameId,
        mode,
        target,
        launchedPid,
        startedAtMs: start,
        initialActiveSeconds: savedActiveSeconds,
      })
      continue
    }

    const end = Number.isFinite(checkpoint) ? checkpoint : start
    const endedAt = new Date(
      Number.isFinite(end) ? Math.min(end, recoveredAt.getTime()) : recoveredAt.getTime(),
    )
    const wallSeconds =
      Number.isFinite(start) && endedAt.getTime() > start
        ? Math.floor((endedAt.getTime() - start) / 1000)
        : 0
    const recoveredActiveSeconds =
      savedActiveSeconds > 0
        ? Math.min(savedActiveSeconds, wallSeconds || savedActiveSeconds)
        : !trackActiveWindowOnly && Number.isFinite(checkpoint)
          ? wallSeconds
          : 0

    const result = await finalizeGameSession(row.gameId, {
      endedAt,
      recovering: true,
      activeSeconds: recoveredActiveSeconds,
      resumeAt: stillRunning ? recoveredAt : undefined,
    })

    if (result.finalized && stillRunning) {
      startTrackingGame({
        gameId: row.gameId,
        mode,
        target,
        launchedPid,
        startedAtMs: recoveredAt.getTime(),
      })
    }
  }
}
