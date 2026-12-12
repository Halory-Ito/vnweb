import dayjs from 'dayjs'
import { and, eq, inArray, or, sql } from 'drizzle-orm'
import path from 'node:path'

import { isPlatformEnabledOnServer } from './platform-visibility'
import { GameIdMapTable, GameInfoTable, GamePlayTable, relateWebsiteTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import { localizeGameImageFields } from '@/lib/server/game-image-storage'
import { syncVndbCharactersByGameId } from '@/lib/server/vndb-character-sync'
import { isMetadataProvider, isValidPlatformFeaturePair } from '@/lib/settings/platform-visibility'

import type { GameInfo } from '@/types/game'

function matchesExecutable(exePath: string) {
  const absolutePath = path.resolve(exePath).replaceAll('\\', '/')
  return sql`lower(replace(${GamePlayTable.exePath}, char(92), '/')) = lower(${absolutePath})`
}

export type PendingGame = {
  scannerId: number
  root: string
  provider: string
  externalId: string
  exePath: string
  gameInfo: GameInfo
  downloadCharacters: boolean
}

export async function alreadyImported(
  { gameInfo, provider, externalId, exePath }: PendingGame,
  reader: Pick<typeof db, 'select'> = db,
) {
  const names = [
    ...new Set([gameInfo.name, gameInfo.nameCn].map((name) => name?.trim()).filter(Boolean)),
  ]
  const [existing] = await reader
    .select({ id: GameInfoTable.id })
    .from(GameInfoTable)
    .where(
      or(
        inArray(
          GameInfoTable.id,
          reader
            .select({ id: GameIdMapTable.gameId })
            .from(GameIdMapTable)
            .where(
              and(eq(GameIdMapTable.provider, provider), eq(GameIdMapTable.externalId, externalId)),
            ),
        ),
        inArray(
          GameInfoTable.id,
          reader
            .select({ id: GamePlayTable.gameId })
            .from(GamePlayTable)
            .where(matchesExecutable(exePath)),
        ),
        inArray(GameInfoTable.name, names),
        inArray(GameInfoTable.nameCn, names),
      ),
    )
    .limit(1)
  return !!existing
}

export async function importGame(game: PendingGame) {
  const { gameInfo, provider, externalId, exePath } = game
  const uniqueName = (gameInfo.nameCn || gameInfo.name).trim()
  if (await alreadyImported(game)) return null
  let localizedCover = gameInfo.cover || ''
  if (
    localizedCover &&
    isMetadataProvider(provider) &&
    isValidPlatformFeaturePair('game-cover', provider) &&
    !(await isPlatformEnabledOnServer(provider, 'game-cover'))
  )
    localizedCover = ''
  if (localizedCover) {
    try {
      const localizedImages = await localizeGameImageFields({
        gameName: gameInfo.nameCn || gameInfo.name || uniqueName,
        releaseDate: gameInfo.date,
        cover: localizedCover,
      })
      if (localizedImages.cover) {
        localizedCover = localizedImages.cover
      }
    } catch {
      // 保留原始封面地址，避免因图片拉取超时导致游戏资料丢失
    }
  }

  const insertedId = await db.transaction(async (tx) => {
    if (await alreadyImported(game, tx)) return null
    const now = dayjs().toISOString()
    const inserted = await tx
      .insert(GameInfoTable)
      .values({
        date: gameInfo.date || '',
        cover: localizedCover,
        icon: '',
        logo: '',
        bg: '',
        summary: gameInfo.summary || '',
        name: gameInfo.name || uniqueName,
        nameCn: gameInfo.nameCn || gameInfo.name || uniqueName,
        tags: (gameInfo.tags || []).join(','),
        nsfw: gameInfo.nsfw ? 1 : 0,
        ailases: (gameInfo.ailases || []).join(','),
        platforms: (gameInfo.platforms || []).join(','),
        gameType: gameInfo.gameType || '',
        gameEngine: gameInfo.gameEngine || '',
        music: gameInfo.music || '',
        script: gameInfo.script || '',
        graphic: gameInfo.graphic || '',
        originalPainter: gameInfo.originalPainter || '',
        animationProduction: gameInfo.animationProduction || '',
        developer: gameInfo.developer || '',
        publisher: gameInfo.publisher || '',
        programmer: gameInfo.programmer || '',
        createdAt: now,
        updatedAt: now,
      })
      .returning({ id: GameInfoTable.id })

    const gameId = inserted[0]?.id
    if (!gameId) {
      throw new Error('写入游戏失败')
    }

    await tx.insert(GamePlayTable).values({
      gameId,
      exePath: exePath || '',
    })

    if (provider && externalId) {
      await tx
        .insert(GameIdMapTable)
        .values({
          gameId,
          provider,
          externalId,
        })
        .onConflictDoNothing({
          target: [GameIdMapTable.gameId, GameIdMapTable.provider, GameIdMapTable.externalId],
        })
    }

    const websites = [...(gameInfo.websites || []), ...(gameInfo.links || [])]
      .map((item) => {
        const entries = Object.entries(item)
        if (entries.length === 0) {
          return null
        }
        const [name, url] = entries[0]
        if (!name || !url) {
          return null
        }
        return { gameId, name, url }
      })
      .filter((item): item is { gameId: number; name: string; url: string } => item !== null)

    if (websites.length > 0) {
      await tx.insert(relateWebsiteTable).values(websites)
    }

    return gameId
  })
  if (!insertedId) return null
  if (!game.downloadCharacters) return 0
  const gameId = insertedId
  try {
    const syncResult = await syncVndbCharactersByGameId(gameId, {
      source: provider,
      saveImagesToLocal: true,
    })
    return syncResult.inserted + syncResult.updated
  } catch (error) {
    console.error('Scan character sync failed:', { gameId, provider, error })
    return 0
  }
}
