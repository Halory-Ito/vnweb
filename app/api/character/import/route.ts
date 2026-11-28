import { eq } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'

import { GameIdMapTable, GameInfoTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import { getCharacterProvider } from '@/lib/providers/characters'
import { isPlatformEnabledOnServer } from '@/lib/server/platform-visibility'
import { searchGameIdByProvider, type ScanProviderId } from '@/lib/server/scan-providers'
import { syncVndbCharactersByGameId } from '@/lib/server/vndb-character-sync'
import { isPlatformVisibilityKey } from '@/lib/settings/platform-visibility'

import type { CharacterImportRequest, CharacterImportResult } from '@/types/character'

const buildSearchKeywords = (source: string, name: string, nameCn: string) => {
  const ordered = source === 'vndb' ? [name, nameCn] : [nameCn, name]
  return Array.from(new Set(ordered.map((item) => item.trim()).filter(Boolean)))
}

export async function POST(req: NextRequest) {
  try {
    const payload = (await req.json().catch(() => ({}))) as Partial<CharacterImportRequest>
    const gameId = Number(payload.gameId)

    if (!Number.isInteger(gameId) || gameId <= 0) {
      return NextResponse.json({ error: '无效的游戏 ID' }, { status: 400 })
    }

    const source = typeof payload.source === 'string' ? payload.source.trim().toLowerCase() : ''
    const provider = getCharacterProvider(source)
    if (!provider) {
      return NextResponse.json({ error: '不支持的角色数据源' }, { status: 400 })
    }

    if (
      isPlatformVisibilityKey(source) &&
      !(await isPlatformEnabledOnServer(source, 'character-metadata'))
    ) {
      return NextResponse.json({ error: '该角色数据源未在「设置 → 平台」中开启' }, { status: 403 })
    }

    const gameRows = await db
      .select({
        id: GameInfoTable.id,
        name: GameInfoTable.name,
        nameCn: GameInfoTable.nameCn,
      })
      .from(GameInfoTable)
      .where(eq(GameInfoTable.id, gameId))
      .limit(1)

    const game = gameRows[0]
    if (!game) {
      return NextResponse.json({ error: '未找到对应的游戏' }, { status: 404 })
    }

    const autoSearch = payload.autoSearch ?? true
    const saveImagesToLocal = payload.saveImagesToLocal ?? true
    const syncMode = payload.syncMode === 'replace' ? 'replace' : 'merge'

    let externalId = (await provider.resolveExternalId(gameId)) ?? ''

    if (!externalId && autoSearch) {
      const keywords = buildSearchKeywords(source, game.name, game.nameCn)
      for (const keyword of keywords) {
        const foundId = await searchGameIdByProvider(source as ScanProviderId, keyword)
        if (!foundId) {
          continue
        }
        const normalized = provider.normalizeExternalId(foundId)
        if (!normalized) {
          continue
        }
        externalId = normalized
        await db
          .insert(GameIdMapTable)
          .values({
            gameId,
            provider: source,
            externalId,
          })
          .onConflictDoNothing()
        break
      }
    }

    if (!externalId) {
      const skipped: CharacterImportResult = {
        gameId,
        status: 'skipped',
        reason: autoSearch ? '未搜索到匹配的外部条目' : '未关联外部数据源 ID',
        total: 0,
        inserted: 0,
        updated: 0,
      }
      return NextResponse.json({ data: skipped })
    }

    const syncResult = await syncVndbCharactersByGameId(gameId, {
      source,
      saveImagesToLocal,
      syncMode,
    })

    if (syncResult.total === 0) {
      const skipped: CharacterImportResult = {
        gameId,
        status: 'skipped',
        reason: '该数据源暂无角色信息',
        externalId,
        total: 0,
        inserted: 0,
        updated: 0,
      }
      return NextResponse.json({ data: skipped })
    }

    const imported: CharacterImportResult = {
      gameId,
      status: 'imported',
      externalId,
      total: syncResult.total,
      inserted: syncResult.inserted,
      updated: syncResult.updated,
      removed: syncResult.removed,
    }
    return NextResponse.json({ data: imported })
  } catch (error) {
    console.error('Import characters failed:', error)
    return NextResponse.json(
      { error: (error as Error).message || '批量导入角色失败' },
      { status: 500 },
    )
  }
}
