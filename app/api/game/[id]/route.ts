import { eq } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'
import path from 'node:path'

import {
  CGTable,
  CharacterTable,
  CollectionGameTable,
  GameIdMapTable,
  GameInfoTable,
  GameMemoryTable,
  GameOstTable,
  GamePlayTable,
  GameStatusEventTable,
  GameStatusTable,
  GamePvTable,
  GameRecordTable,
  relateWebsiteTable,
} from '@/db/schema'
import { db } from '@/lib/drizzle'
import { parseExternalSourceIds } from '@/lib/external-source-ids'
import {
  isValidGameTrackingMode,
  normalizeGameTrackingMode,
  normalizeTrackingTargetForMode,
} from '@/lib/game-tracking'
import { cleanupUnusedCgImages } from '@/lib/server/cg-storage'
import { ensureDatabaseMigrated } from '@/lib/server/database-migrate'
import {
  ensureGameCompletionSchema,
  isCompletedStatus,
  resolveCompletedAt,
} from '@/lib/server/game-completion'
import { localizeGameImageFieldsInBackground } from '@/lib/server/game-image-storage'
import { getLatestTimerEndAt } from '@/lib/server/game-last-run'
import { ensureGameMagpieSchema } from '@/lib/server/game-magpie-schema'
import { ensureGameStatusSchema, runGameStatusTransaction } from '@/lib/server/game-status-settings'
import { getTrackedGameSnapshot } from '@/lib/server/game-tracker'
import { ensureGameTrackingSchema } from '@/lib/server/game-tracking-schema'
import { syncVndbCharactersByGameId } from '@/lib/server/vndb-character-sync'
import { normalizeGameMagpieConfig } from '@/lib/settings/magpie-settings'

const parseCsv = (value: string) =>
  value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)

const normalizeText = (value: unknown): string => {
  if (typeof value !== 'string') {
    return ''
  }
  return value.trim()
}

const normalizeStringList = (value: unknown): string[] => {
  if (Array.isArray(value)) {
    return value.map((item) => (typeof item === 'string' ? item.trim() : '')).filter(Boolean)
  }

  if (typeof value === 'string') {
    return value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
  }

  return []
}

const normalizeWindowsPathInput = (value: string) => {
  const trimmed = value.trim()
  if (!trimmed) {
    return ''
  }

  const withBackslash = trimmed.replace(/\//g, '\\')
  return path.win32.normalize(withBackslash)
}

const getGameById = async (_req: NextRequest, context: { params: Promise<{ id: string }> }) => {
  try {
    const { id } = await context.params
    const gameId = Number(id)

    if (!Number.isInteger(gameId) || gameId <= 0) {
      return NextResponse.json({ error: 'Invalid game id' }, { status: 400 })
    }

    const gameRows = await db
      .select()
      .from(GameInfoTable)
      .where(eq(GameInfoTable.id, gameId))
      .limit(1)

    const game = gameRows[0]
    if (!game) {
      return NextResponse.json({ error: 'Game not found' }, { status: 404 })
    }

    const websites = await db
      .select({
        id: relateWebsiteTable.id,
        name: relateWebsiteTable.name,
        url: relateWebsiteTable.url,
      })
      .from(relateWebsiteTable)
      .where(eq(relateWebsiteTable.gameId, gameId))

    await Promise.all([ensureGameTrackingSchema(), ensureGameMagpieSchema()])

    const playRows = await db
      .select({
        id: GamePlayTable.id,
        totalPlayTime: GamePlayTable.totalPlayTime,
        playCount: GamePlayTable.playCount,
        rating: GamePlayTable.rating,
        lastLaunchedAt: GamePlayTable.lastLaunchedAt,
        status: GamePlayTable.status,
        isRunning: GamePlayTable.isRunning,
        exePath: GamePlayTable.exePath,
        trackingMode: GamePlayTable.trackingMode,
        trackingTarget: GamePlayTable.trackingTarget,
        trackingLastSeenAt: GamePlayTable.trackingLastSeenAt,
        trackingActiveSeconds: GamePlayTable.trackingActiveSeconds,
        magpieConfig: GamePlayTable.magpieConfig,
      })
      .from(GamePlayTable)
      .where(eq(GamePlayTable.gameId, gameId))
      .limit(1)

    const idMapRows = await db
      .select({
        provider: GameIdMapTable.provider,
        externalId: GameIdMapTable.externalId,
      })
      .from(GameIdMapTable)
      .where(eq(GameIdMapTable.gameId, gameId))
      .orderBy(GameIdMapTable.provider, GameIdMapTable.externalId)

    const recordRows = await db
      .select({
        playDate: GameRecordTable.playDate,
        playTime: GameRecordTable.playTime,
      })
      .from(GameRecordTable)
      .where(eq(GameRecordTable.gameId, gameId))

    const playData = playRows[0]
    const lastLaunchedAt = getLatestTimerEndAt(recordRows)
    const isRunning = (playData?.isRunning ?? 0) === 1
    let currentSessionSeconds = 0
    if (isRunning) {
      const tracked = getTrackedGameSnapshot(gameId)
      const dbActiveSeconds = Math.max(0, Math.floor(playData?.trackingActiveSeconds ?? 0))
      const hasCheckpoint = Boolean(playData?.trackingLastSeenAt?.trim())
      if (tracked) {
        currentSessionSeconds = Math.max(dbActiveSeconds, tracked.activeSeconds)
      } else if (hasCheckpoint) {
        currentSessionSeconds = dbActiveSeconds
      } else if (playData?.lastLaunchedAt) {
        currentSessionSeconds = Math.max(
          0,
          Math.floor((Date.now() - new Date(playData.lastLaunchedAt).getTime()) / 1000),
        )
      }
    }

    return NextResponse.json({
      data: {
        id: game.id,
        date: game.date,
        cover: game.cover,
        icon: game.icon,
        logo: game.logo,
        bg: game.bg,
        summary: game.summary,
        name: game.name,
        nameCn: game.nameCn,
        tags: parseCsv(game.tags),
        nsfw: game.nsfw === 1,
        ailases: parseCsv(game.ailases),
        platforms: parseCsv(game.platforms),
        gameType: game.gameType,
        gameEngine: game.gameEngine,
        music: game.music,
        script: game.script,
        graphic: game.graphic,
        originalPainter: game.originalPainter,
        animationProduction: game.animationProduction,
        developer: game.developer,
        publisher: game.publisher,
        programmer: game.programmer,
        saveDir: game.saveDir,
        createdAt: game.createdAt,
        updatedAt: game.updatedAt,
        websites,
        exePath: playData?.exePath ?? '',
        totalPlayTime: playData?.totalPlayTime ?? 0,
        playCount: playData?.playCount ?? 0,
        rating: playData?.rating ?? 0,
        lastLaunchedAt,
        playStatus: playData?.status ?? 0,
        isRunning,
        currentSessionSeconds,
        trackingMode: normalizeGameTrackingMode(playData?.trackingMode),
        trackingTarget: playData?.trackingTarget ?? '',
        magpieConfig: normalizeGameMagpieConfig(playData?.magpieConfig),
        externalSourceIds: idMapRows.map((item) => `${item.provider}:${item.externalId}`).join(';'),
      },
    })
  } catch (error) {
    console.error('Get game by id failed:', error)
    return NextResponse.json({ error: 'Failed to query game info' }, { status: 500 })
  }
}

const updateGame = async (req: NextRequest, context: { params: Promise<{ id: string }> }) => {
  try {
    const { id } = await context.params
    const gameId = Number(id)

    if (!Number.isInteger(gameId) || gameId <= 0) {
      return NextResponse.json({ error: 'Invalid game id' }, { status: 400 })
    }

    const payload = (await req.json().catch(() => ({}))) as {
      status?: number
      rating?: number
      exePath?: string
      saveDir?: string
      trackingMode?: string
      trackingTarget?: string
      magpieConfig?: unknown
      cover?: string
      bg?: string
      icon?: string
      logo?: string
      date?: string
      summary?: string
      name?: string
      nameCn?: string
      tags?: string[] | string
      nsfw?: boolean | number
      ailases?: string[] | string
      platforms?: string[] | string
      gameType?: string
      gameEngine?: string
      music?: string
      script?: string
      graphic?: string
      originalPainter?: string
      animationProduction?: string
      developer?: string
      publisher?: string
      programmer?: string
      externalSourceIds?: string
    }

    const gameRows = await db
      .select({
        id: GameInfoTable.id,
        name: GameInfoTable.name,
        nameCn: GameInfoTable.nameCn,
        date: GameInfoTable.date,
        cover: GameInfoTable.cover,
        bg: GameInfoTable.bg,
        icon: GameInfoTable.icon,
        logo: GameInfoTable.logo,
      })
      .from(GameInfoTable)
      .where(eq(GameInfoTable.id, gameId))
      .limit(1)

    if (!gameRows[0]) {
      return NextResponse.json({ error: 'Game not found' }, { status: 404 })
    }

    const hasSettingsPayload =
      payload.exePath !== undefined ||
      payload.saveDir !== undefined ||
      payload.trackingMode !== undefined ||
      payload.trackingTarget !== undefined ||
      payload.magpieConfig !== undefined ||
      payload.cover !== undefined ||
      payload.bg !== undefined ||
      payload.icon !== undefined ||
      payload.logo !== undefined

    if (payload.trackingMode !== undefined && !isValidGameTrackingMode(payload.trackingMode)) {
      return NextResponse.json({ error: '无效的追踪模式' }, { status: 400 })
    }

    const hasBasicInfoPayload =
      payload.date !== undefined ||
      payload.summary !== undefined ||
      payload.name !== undefined ||
      payload.nameCn !== undefined ||
      payload.tags !== undefined ||
      payload.nsfw !== undefined ||
      payload.ailases !== undefined ||
      payload.platforms !== undefined ||
      payload.gameType !== undefined ||
      payload.gameEngine !== undefined ||
      payload.music !== undefined ||
      payload.script !== undefined ||
      payload.graphic !== undefined ||
      payload.originalPainter !== undefined ||
      payload.animationProduction !== undefined ||
      payload.developer !== undefined ||
      payload.publisher !== undefined ||
      payload.programmer !== undefined ||
      payload.externalSourceIds !== undefined

    const hasRatingPayload = payload.rating !== undefined

    const parsedExternalSourceIds =
      payload.externalSourceIds !== undefined
        ? parseExternalSourceIds(payload.externalSourceIds, { strict: true })
        : undefined

    if (payload.externalSourceIds !== undefined && parsedExternalSourceIds === null) {
      return NextResponse.json(
        {
          error:
            '外部数据源id格式错误，应为 provider1:id1;provider2:id2（支持分号、逗号、顿号分隔）',
        },
        { status: 400 },
      )
    }

    if (hasSettingsPayload || hasBasicInfoPayload) {
      const now = new Date().toISOString()
      const currentGame = gameRows[0]

      const nextCover = payload.cover !== undefined ? normalizeText(payload.cover) : undefined
      const nextBg = payload.bg !== undefined ? normalizeText(payload.bg) : undefined
      const nextIcon = payload.icon !== undefined ? normalizeText(payload.icon) : undefined
      const nextLogo = payload.logo !== undefined ? normalizeText(payload.logo) : undefined

      const coverChanged = nextCover !== undefined && nextCover !== (currentGame.cover || '')
      const bgChanged = nextBg !== undefined && nextBg !== (currentGame.bg || '')
      const iconChanged = nextIcon !== undefined && nextIcon !== (currentGame.icon || '')
      const logoChanged = nextLogo !== undefined && nextLogo !== (currentGame.logo || '')

      const localizedImages = localizeGameImageFieldsInBackground({
        gameName:
          normalizeText(payload.nameCn ?? '') ||
          normalizeText(payload.name ?? '') ||
          currentGame.nameCn ||
          currentGame.name ||
          `game_${gameId}`,
        releaseDate: normalizeText(payload.date ?? '') || currentGame.date || undefined,
        cover: coverChanged ? nextCover : undefined,
        bg: bgChanged ? nextBg : undefined,
        icon: iconChanged ? nextIcon : undefined,
        logo: logoChanged ? nextLogo : undefined,
      })

      const gamePatch: Partial<{
        date: string
        cover: string
        summary: string
        name: string
        nameCn: string
        tags: string
        nsfw: number
        ailases: string
        platforms: string
        gameType: string
        gameEngine: string
        music: string
        script: string
        graphic: string
        originalPainter: string
        animationProduction: string
        developer: string
        publisher: string
        programmer: string
        saveDir: string
        bg: string
        icon: string
        logo: string
        updatedAt: string
      }> = {
        updatedAt: now,
      }

      if (coverChanged) {
        gamePatch.cover = localizedImages.cover || nextCover || ''
      }
      if (payload.summary !== undefined) {
        gamePatch.summary = normalizeText(payload.summary)
      }
      if (payload.name !== undefined) {
        gamePatch.name = normalizeText(payload.name)
      }
      if (payload.nameCn !== undefined) {
        gamePatch.nameCn = normalizeText(payload.nameCn)
      }
      if (payload.date !== undefined) {
        gamePatch.date = normalizeText(payload.date)
      }
      if (payload.tags !== undefined) {
        gamePatch.tags = normalizeStringList(payload.tags).join(',')
      }
      if (payload.nsfw !== undefined) {
        gamePatch.nsfw = payload.nsfw ? 1 : 0
      }
      if (payload.ailases !== undefined) {
        gamePatch.ailases = normalizeStringList(payload.ailases).join(',')
      }
      if (payload.platforms !== undefined) {
        gamePatch.platforms = normalizeStringList(payload.platforms).join(',')
      }
      if (payload.gameType !== undefined) {
        gamePatch.gameType = normalizeText(payload.gameType)
      }
      if (payload.gameEngine !== undefined) {
        gamePatch.gameEngine = normalizeText(payload.gameEngine)
      }
      if (payload.music !== undefined) {
        gamePatch.music = normalizeText(payload.music)
      }
      if (payload.script !== undefined) {
        gamePatch.script = normalizeText(payload.script)
      }
      if (payload.graphic !== undefined) {
        gamePatch.graphic = normalizeText(payload.graphic)
      }
      if (payload.originalPainter !== undefined) {
        gamePatch.originalPainter = normalizeText(payload.originalPainter)
      }
      if (payload.animationProduction !== undefined) {
        gamePatch.animationProduction = normalizeText(payload.animationProduction)
      }
      if (payload.developer !== undefined) {
        gamePatch.developer = normalizeText(payload.developer)
      }
      if (payload.publisher !== undefined) {
        gamePatch.publisher = normalizeText(payload.publisher)
      }
      if (payload.programmer !== undefined) {
        gamePatch.programmer = normalizeText(payload.programmer)
      }
      if (payload.saveDir !== undefined) {
        gamePatch.saveDir = normalizeWindowsPathInput(payload.saveDir)
      }
      if (bgChanged) {
        gamePatch.bg = localizedImages.bg || nextBg || ''
      }
      if (iconChanged) {
        gamePatch.icon = localizedImages.icon || nextIcon || ''
      }
      if (logoChanged) {
        gamePatch.logo = localizedImages.logo || nextLogo || ''
      }

      await db.update(GameInfoTable).set(gamePatch).where(eq(GameInfoTable.id, gameId))

      if (parsedExternalSourceIds !== undefined && parsedExternalSourceIds !== null) {
        const hadVndbBindingBefore = await db
          .select({ provider: GameIdMapTable.provider })
          .from(GameIdMapTable)
          .where(eq(GameIdMapTable.gameId, gameId))

        const wasBoundVndb = hadVndbBindingBefore.some(
          (item) => item.provider.trim().toLowerCase() === 'vndb',
        )

        const hasVndbBindingNow = parsedExternalSourceIds.some(
          (item) => item.provider.trim().toLowerCase() === 'vndb',
        )

        await db.transaction(async (tx) => {
          await tx.delete(GameIdMapTable).where(eq(GameIdMapTable.gameId, gameId))

          if (parsedExternalSourceIds.length > 0) {
            await tx
              .insert(GameIdMapTable)
              .values(
                parsedExternalSourceIds.map((item) => ({
                  gameId,
                  provider: item.provider,
                  externalId: item.externalId,
                })),
              )
              .onConflictDoNothing({
                target: [GameIdMapTable.gameId, GameIdMapTable.provider, GameIdMapTable.externalId],
              })
          }
        })

        if (!wasBoundVndb && hasVndbBindingNow) {
          void syncVndbCharactersByGameId(gameId).catch((error) => {
            console.error('Auto sync VNDB characters failed:', error)
          })
        }
      }

      if (
        payload.exePath !== undefined ||
        payload.trackingMode !== undefined ||
        payload.trackingTarget !== undefined ||
        payload.magpieConfig !== undefined
      ) {
        await Promise.all([ensureGameTrackingSchema(), ensureGameMagpieSchema()])
        const playRows = await db
          .select({
            id: GamePlayTable.id,
            trackingMode: GamePlayTable.trackingMode,
          })
          .from(GamePlayTable)
          .where(eq(GamePlayTable.gameId, gameId))
          .limit(1)

        const play = playRows[0]
        const effectiveTrackingMode =
          payload.trackingMode !== undefined
            ? normalizeGameTrackingMode(payload.trackingMode)
            : normalizeGameTrackingMode(play?.trackingMode)

        const playPatch: Partial<{
          exePath: string
          trackingMode: string
          trackingTarget: string
          magpieConfig: string
        }> = {}

        if (payload.exePath !== undefined) {
          playPatch.exePath = normalizeWindowsPathInput(payload.exePath)
        }
        if (payload.trackingMode !== undefined) {
          playPatch.trackingMode = effectiveTrackingMode
        }
        if (payload.trackingTarget !== undefined) {
          playPatch.trackingTarget = normalizeTrackingTargetForMode(
            effectiveTrackingMode,
            payload.trackingTarget,
          )
        }
        const normalizedGameMagpieConfig =
          payload.magpieConfig !== undefined
            ? normalizeGameMagpieConfig(payload.magpieConfig)
            : null

        if (normalizedGameMagpieConfig) {
          playPatch.magpieConfig = JSON.stringify(normalizedGameMagpieConfig)
        }

        if (play) {
          await db.update(GamePlayTable).set(playPatch).where(eq(GamePlayTable.id, play.id))
        } else {
          await db.insert(GamePlayTable).values({
            gameId,
            exePath: playPatch.exePath ?? '',
            trackingMode: playPatch.trackingMode ?? 'file',
            trackingTarget: playPatch.trackingTarget ?? '',
            magpieConfig: playPatch.magpieConfig ?? '',
          })
        }

        return NextResponse.json({
          data: {
            updated: true,
          },
        })
      }

      return NextResponse.json({
        data: {
          updated: true,
        },
      })
    }

    if (hasRatingPayload) {
      const nextRating = Number(payload.rating)
      if (!Number.isInteger(nextRating) || nextRating < 0 || nextRating > 10) {
        return NextResponse.json({ error: 'Invalid rating' }, { status: 400 })
      }

      const playRows = await db
        .select({
          id: GamePlayTable.id,
        })
        .from(GamePlayTable)
        .where(eq(GamePlayTable.gameId, gameId))
        .limit(1)

      const play = playRows[0]
      if (play) {
        await db
          .update(GamePlayTable)
          .set({
            rating: nextRating,
          })
          .where(eq(GamePlayTable.id, play.id))
      } else {
        await db.insert(GamePlayTable).values({
          gameId,
          rating: nextRating,
        })
      }

      return NextResponse.json({
        data: {
          rating: nextRating,
        },
      })
    }

    const nextStatus = Number(payload.status)
    if (!Number.isSafeInteger(nextStatus) || nextStatus < -1) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
    }

    await ensureDatabaseMigrated()
    await ensureGameCompletionSchema()
    await ensureGameStatusSchema()
    await ensureGameTrackingSchema()
    await ensureGameMagpieSchema()

    const updated = await runGameStatusTransaction(async (tx) => {
      const [status] = await tx
        .select({ id: GameStatusTable.id, name: GameStatusTable.name })
        .from(GameStatusTable)
        .where(eq(GameStatusTable.id, nextStatus))
      if (!status) return false

      const [play] = await tx
        .select({
          id: GamePlayTable.id,
          completedAt: GamePlayTable.completedAt,
          status: GamePlayTable.status,
        })
        .from(GamePlayTable)
        .where(eq(GamePlayTable.gameId, gameId))
        .limit(1)

      const newlyCompleted = isCompletedStatus(nextStatus) && !isCompletedStatus(play?.status ?? 0)
      const values = {
        status: nextStatus,
        completedAt: resolveCompletedAt(nextStatus, newlyCompleted ? undefined : play?.completedAt),
      }
      if (play) {
        await tx.update(GamePlayTable).set(values).where(eq(GamePlayTable.id, play.id))
      } else {
        await tx.insert(GamePlayTable).values({ gameId, ...values })
        if (nextStatus !== 0) {
          const [previous] = await tx
            .select({ name: GameStatusTable.name })
            .from(GameStatusTable)
            .where(eq(GameStatusTable.id, 0))
          await tx.insert(GameStatusEventTable).values({
            gameId,
            changedAt: values.completedAt || new Date().toISOString(),
            previousStatus: 0,
            previousName: previous?.name,
            status: nextStatus,
            statusName: status.name,
          })
        }
      }
      return true
    })

    if (!updated) {
      return NextResponse.json({ error: '该游戏状态已不存在，请重新选择' }, { status: 400 })
    }

    return NextResponse.json({
      data: {
        status: nextStatus,
      },
    })
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message || 'Failed to update play status' },
      { status: 500 },
    )
  }
}

const deleteGameById = async (_req: NextRequest, context: { params: Promise<{ id: string }> }) => {
  try {
    const { id } = await context.params
    const gameId = Number(id)

    if (!Number.isInteger(gameId) || gameId <= 0) {
      return NextResponse.json({ error: 'Invalid game id' }, { status: 400 })
    }

    const gameRows = await db
      .select({ id: GameInfoTable.id })
      .from(GameInfoTable)
      .where(eq(GameInfoTable.id, gameId))
      .limit(1)

    if (!gameRows[0]) {
      return NextResponse.json({ error: 'Game not found' }, { status: 404 })
    }

    const cgRows = await db
      .select({
        url: CGTable.url,
        thumbnail: CGTable.thumbnail,
      })
      .from(CGTable)
      .where(eq(CGTable.gameId, gameId))

    await ensureDatabaseMigrated()
    await db.transaction(async (tx) => {
      await tx.delete(CGTable).where(eq(CGTable.gameId, gameId))
      await tx.delete(GamePlayTable).where(eq(GamePlayTable.gameId, gameId))
      await tx.delete(GameRecordTable).where(eq(GameRecordTable.gameId, gameId))
      await tx.delete(GameStatusEventTable).where(eq(GameStatusEventTable.gameId, gameId))
      await tx.delete(GamePvTable).where(eq(GamePvTable.gameId, gameId))
      await tx.delete(GameOstTable).where(eq(GameOstTable.gameId, gameId))
      await tx.delete(GameMemoryTable).where(eq(GameMemoryTable.gameId, gameId))
      await tx.delete(CharacterTable).where(eq(CharacterTable.gameId, gameId))
      await tx.delete(CollectionGameTable).where(eq(CollectionGameTable.gameId, gameId))
      await tx.delete(GameIdMapTable).where(eq(GameIdMapTable.gameId, gameId))
      await tx.delete(relateWebsiteTable).where(eq(relateWebsiteTable.gameId, gameId))
      await tx.delete(GameInfoTable).where(eq(GameInfoTable.id, gameId))
    })

    if (cgRows.length > 0) {
      await cleanupUnusedCgImages(cgRows)
    }

    return NextResponse.json({
      data: {
        deleted: true,
        id: gameId,
      },
    })
  } catch (error) {
    console.error('Delete game by id failed:', error)
    return NextResponse.json({ error: 'Failed to delete game' }, { status: 500 })
  }
}

export { getGameById as GET, updateGame as PATCH, deleteGameById as DELETE }
