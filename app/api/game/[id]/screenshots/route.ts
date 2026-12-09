import { NextRequest, NextResponse } from 'next/server'

import {
  getGameScreenshotsResult,
  readScreenshotSettings,
  validateScreenshotRootDirectory,
  writeScreenshotSettings,
} from '@/lib/server/game-screenshots'
import {
  isScreenshotMatchMode,
  normalizeScreenshotKeyword,
} from '@/lib/settings/screenshot-settings'

import type { UpdateGameScreenshotSettingsPayload } from '@/types/game-screenshot'

function parseGameId(raw: string): number | null {
  const gameId = Number(raw)
  return Number.isInteger(gameId) && gameId > 0 ? gameId : null
}

export async function GET(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params
    const gameId = parseGameId(id)
    if (!gameId) {
      return NextResponse.json({ error: '无效的游戏 id' }, { status: 400 })
    }

    const data = await getGameScreenshotsResult(gameId)
    if (!data) {
      return NextResponse.json({ error: '游戏不存在' }, { status: 404 })
    }

    return NextResponse.json({ data })
  } catch (error) {
    console.error('Get game screenshots failed:', error)
    return NextResponse.json(
      { error: (error as Error).message || '读取游戏截图失败' },
      { status: 500 },
    )
  }
}

export async function PUT(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params
    const gameId = parseGameId(id)
    if (!gameId) {
      return NextResponse.json({ error: '无效的游戏 id' }, { status: 400 })
    }

    const rawBody = (await request.json().catch(() => null)) as unknown
    if (!rawBody || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
      return NextResponse.json({ error: '无效的请求参数' }, { status: 400 })
    }

    const body = rawBody as UpdateGameScreenshotSettingsPayload
    const current = await readScreenshotSettings()
    const nextOverrides = { ...current.gameOverrides }
    let nextRootDirectory = current.rootDirectory
    let nextMatchMode = current.matchMode

    if ('rootDirectory' in body && body.rootDirectory !== undefined) {
      if (typeof body.rootDirectory !== 'string') {
        return NextResponse.json({ error: '截图根目录格式无效' }, { status: 400 })
      }
      const validated = await validateScreenshotRootDirectory(body.rootDirectory)
      if (validated === null) {
        return NextResponse.json({ error: '请选择存在的本地绝对目录路径' }, { status: 400 })
      }
      nextRootDirectory = validated
    }

    if ('matchMode' in body && body.matchMode !== undefined) {
      if (!isScreenshotMatchMode(body.matchMode)) {
        return NextResponse.json({ error: '无效的截图匹配方式' }, { status: 400 })
      }
      nextMatchMode = body.matchMode
    }

    if ('customKeyword' in body && body.customKeyword !== undefined) {
      if (typeof body.customKeyword !== 'string') {
        return NextResponse.json({ error: '匹配关键词格式无效' }, { status: 400 })
      }
      const keyword = normalizeScreenshotKeyword(body.customKeyword)
      if (keyword) {
        nextOverrides[String(gameId)] = { keyword }
      } else {
        delete nextOverrides[String(gameId)]
      }
    }

    await writeScreenshotSettings({
      rootDirectory: nextRootDirectory,
      matchMode: nextMatchMode,
      gameOverrides: nextOverrides,
    })

    const data = await getGameScreenshotsResult(gameId)
    if (!data) {
      return NextResponse.json({ error: '游戏不存在' }, { status: 404 })
    }

    return NextResponse.json({ data })
  } catch (error) {
    console.error('Update game screenshot settings failed:', error)
    return NextResponse.json(
      { error: (error as Error).message || '保存截图设置失败' },
      { status: 500 },
    )
  }
}
