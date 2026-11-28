import axios from 'axios'
import { eq, sql } from 'drizzle-orm'

import { getBoundThirdPartyAccount } from '@/app/api/game/third-party-import/_shared'
import { GameIdMapTable, GameInfoTable, GamePlayTable, GameRatingPushTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import { readGameStatusMappings } from '@/lib/server/game-status-mappings'
import { runGameStatusTransaction } from '@/lib/server/game-status-settings'
import { resolveGameSyncEntry } from '@/lib/server/game-status-sync'
import { readPlatformSettings, resolveBangumiEndpoints } from '@/lib/server/platform-settings'
import { GAME_STATUS_SYNC_PROVIDERS } from '@/lib/settings/game-status-sync'

import type {
  GameRatingSyncAvailability,
  GameRatingSyncProvider,
  GameRatingSyncResult,
} from '@/types'

let schemaReady: Promise<void> | undefined

export function ensureGameRatingPushSchema() {
  schemaReady ??= initialize().catch((error) => {
    schemaReady = undefined
    throw error
  })
  return schemaReady
}

async function initialize() {
  await runGameStatusTransaction(async (tx) => {
    await tx.run(sql`
      CREATE TABLE IF NOT EXISTS game_rating_push (
        game_id INTEGER NOT NULL,
        provider TEXT NOT NULL,
        account_id TEXT NOT NULL,
        external_id TEXT NOT NULL,
        rating INTEGER NOT NULL,
        pushed_at TEXT NOT NULL,
        PRIMARY KEY (game_id, provider)
      )
    `)
    await tx.run(sql`
      CREATE TRIGGER IF NOT EXISTS game_rating_push_after_game_delete
      AFTER DELETE ON game_info
      BEGIN
        DELETE FROM game_rating_push WHERE game_id = OLD.id;
      END
    `)
  })
}

async function pushRating(
  provider: GameRatingSyncProvider,
  externalId: string,
  rating: number,
  token: string,
  fallbackBangumiType?: number,
) {
  const settings = await readPlatformSettings()
  const config = { timeout: 10000, maxRedirects: 0, headers: { 'User-Agent': 'vnweb/1.0' } }
  if (provider === 'bangumi') {
    if (settings.bangumi.useMirror && !settings.bangumi.mirrorUrl.trim()) {
      throw new Error('请先填写 Bangumi API 镜像地址')
    }
    const { apiUrl } = resolveBangumiEndpoints(settings.bangumi)
    const url = `${apiUrl}/v0/users/-/collections/${externalId}`
    const headers = { ...config.headers, Authorization: `Bearer ${token}` }
    try {
      await axios.post(url, { rate: rating }, { ...config, headers })
    } catch (error) {
      const status = axios.isAxiosError(error) ? error.response?.status : undefined
      if (status === 400 || status === 422) {
        if (fallbackBangumiType != null) {
          await axios.post(url, { type: fallbackBangumiType, rate: rating }, { ...config, headers })
          return
        }
        throw new Error('Bangumi 尚未收藏该条目，请先同步游玩状态')
      }
      throw error
    }
    return
  }
  const baseUrl = settings.vndb.baseUrl.replace(/\/+$/, '')
  const vote = rating === 0 ? null : rating * 10
  await axios.patch(
    `${baseUrl}/ulist/${externalId}`,
    { vote },
    { ...config, headers: { ...config.headers, Authorization: `Token ${token}` } },
  )
}

export async function readGameRatingSyncAvailability(
  gameId: number,
): Promise<GameRatingSyncAvailability[]> {
  await ensureGameRatingPushSchema()
  const [bindings, pushes] = await Promise.all([
    db
      .select({ provider: GameIdMapTable.provider, externalId: GameIdMapTable.externalId })
      .from(GameIdMapTable)
      .where(eq(GameIdMapTable.gameId, gameId)),
    db.select().from(GameRatingPushTable).where(eq(GameRatingPushTable.gameId, gameId)),
  ])
  return Promise.all(
    GAME_STATUS_SYNC_PROVIDERS.map(async (provider) => {
      const entry = resolveGameSyncEntry(provider, bindings)
      const account = await getBoundThirdPartyAccount(provider)
      const push = pushes.find(
        (row) =>
          row.provider === provider &&
          row.accountId === account?.accountId &&
          row.externalId === entry,
      )
      return {
        provider,
        linked: Boolean(entry),
        accountBound: Boolean(account?.accessToken),
        pushedRating: push?.rating,
        pushedAt: push?.pushedAt,
      }
    }),
  )
}

const pendingSyncs = new Map<string, Promise<GameRatingSyncResult>>()

export async function syncSavedGameRating(
  gameId: number,
  provider: GameRatingSyncProvider,
  expectedRating: number,
) {
  const key = `${gameId}:${provider}`
  const pending = Promise.resolve(pendingSyncs.get(key))
    .catch(() => undefined)
    .then(async (): Promise<GameRatingSyncResult> => {
      await ensureGameRatingPushSchema()
      const [[play], bindings] = await Promise.all([
        db
          .select({ rating: GamePlayTable.rating, status: GamePlayTable.status })
          .from(GamePlayTable)
          .where(eq(GamePlayTable.gameId, gameId))
          .limit(1),
        db
          .select({ provider: GameIdMapTable.provider, externalId: GameIdMapTable.externalId })
          .from(GameIdMapTable)
          .where(eq(GameIdMapTable.gameId, gameId)),
      ])
      const savedRating = play?.rating ?? 0
      if (savedRating !== expectedRating) {
        return { provider, success: false, error: '评分已变更，请刷新后重试' }
      }
      const entry = resolveGameSyncEntry(provider, bindings)
      if (!entry) return { provider, success: false, error: '请先关联有效的平台条目' }
      const fallbackBangumiType =
        provider === 'bangumi' && play?.status != null
          ? (await readGameStatusMappings())[play.status]?.bangumi
          : undefined
      return syncPlatform(gameId, provider, entry, savedRating, fallbackBangumiType)
    })
  pendingSyncs.set(key, pending)
  try {
    return await pending
  } finally {
    if (pendingSyncs.get(key) === pending) pendingSyncs.delete(key)
  }
}

async function syncPlatform(
  gameId: number,
  provider: GameRatingSyncProvider,
  entry: string,
  rating: number,
  fallbackBangumiType?: number,
): Promise<GameRatingSyncResult> {
  try {
    const account = await getBoundThirdPartyAccount(provider)
    if (!account?.accessToken) return { provider, success: false, error: '请先绑定平台账号' }
    await pushRating(provider, entry, rating, account.accessToken, fallbackBangumiType)
    return recordSuccessfulPush(gameId, provider, account.accountId, entry, rating)
  } catch (error) {
    if (!axios.isAxiosError(error)) {
      return {
        provider,
        success: false,
        error: error instanceof Error ? error.message : '同步失败',
      }
    }
    const status = error.response?.status
    const message =
      status === 401 || status === 403
        ? '授权无效或缺少收藏写入权限'
        : status
          ? `平台接口返回 HTTP ${status}`
          : '无法连接平台接口'
    return { provider, success: false, error: message }
  }
}

async function recordSuccessfulPush(
  gameId: number,
  provider: GameRatingSyncProvider,
  accountId: string,
  externalId: string,
  rating: number,
): Promise<GameRatingSyncResult> {
  const receipt = { accountId, externalId, rating, pushedAt: new Date().toISOString() }
  try {
    await runGameStatusTransaction(async (tx) => {
      const [game] = await tx
        .select({ id: GameInfoTable.id })
        .from(GameInfoTable)
        .where(eq(GameInfoTable.id, gameId))
        .limit(1)
      if (!game) return
      await tx
        .insert(GameRatingPushTable)
        .values({ gameId, provider, ...receipt })
        .onConflictDoUpdate({
          target: [GameRatingPushTable.gameId, GameRatingPushTable.provider],
          set: receipt,
        })
    })
    return { provider, success: true }
  } catch (error) {
    console.error('Failed to record successful game rating push', error)
    return { provider, success: false, error: '平台已接收评分，但未能保存推送记录' }
  }
}
