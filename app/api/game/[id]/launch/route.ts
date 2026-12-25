import dayjs from 'dayjs'
import { eq } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

import { GameInfoTable, GamePlayTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import { normalizeGameTrackingMode, resolveEffectiveTrackingTarget } from '@/lib/game-tracking'
import { isLocalGameRequest } from '@/lib/server/game-launch-security'
import { tryLockGameSave } from '@/lib/server/game-save-lock'
import { startTrackingGame } from '@/lib/server/game-tracker'
import { ensureGameTrackingSchema } from '@/lib/server/game-tracking-schema'
import { issueCaptureKey } from '@/lib/server/game-window-capture'
import { launchToolsInPriorityOrder } from '@/lib/server/launch-tools'
import { getAssetsDir } from '@/lib/server/runtime-paths.mjs'
import extractIconFromExe from '@/win/extract-icon'

let launchInProgress = false

const sanitizeFileName = (value: string) =>
  value
    .trim()
    // oxlint-disable-next-line no-control-regex
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '_')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '') || 'game'

const launchGame = async (req: NextRequest, context: { params: Promise<{ id: string }> }) => {
  if (!isLocalGameRequest(req)) {
    return NextResponse.json({ error: '请从本机的 vnweb 页面启动游戏' }, { status: 403 })
  }
  if (process.platform !== 'win32') {
    return NextResponse.json({ error: '仅支持在 Windows 上通过网页启动游戏' }, { status: 400 })
  }
  const payload: unknown = req.body ? await req.json().catch(() => null) : {}
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return NextResponse.json({ error: '无效的启动参数' }, { status: 400 })
  }
  const input = 'exePath' in payload ? payload.exePath : ''
  if (typeof input !== 'string') {
    return NextResponse.json({ error: '无效的游戏可执行文件路径' }, { status: 400 })
  }
  const inputExePath = input.trim()

  if (launchInProgress) {
    return NextResponse.json({ error: '已有游戏启动请求待处理' }, { status: 409 })
  }

  launchInProgress = true
  let releaseSaveLock: (() => void) | null = null
  try {
    const { id } = await context.params
    const gameId = Number(id)

    if (!Number.isInteger(gameId) || gameId <= 0) {
      return NextResponse.json({ error: '无效的游戏 id' }, { status: 400 })
    }

    releaseSaveLock = tryLockGameSave(gameId)
    if (!releaseSaveLock) {
      return NextResponse.json({ error: '游戏存档正在备份或恢复' }, { status: 409 })
    }

    const gameRows = await db
      .select({
        id: GameInfoTable.id,
        name: GameInfoTable.name,
        date: GameInfoTable.date,
      })
      .from(GameInfoTable)
      .where(eq(GameInfoTable.id, gameId))
      .limit(1)

    const game = gameRows[0]
    if (!game) {
      return NextResponse.json({ error: '游戏不存在' }, { status: 404 })
    }

    await ensureGameTrackingSchema()

    const playRows = await db
      .select({
        id: GamePlayTable.id,
        exePath: GamePlayTable.exePath,
        isRunning: GamePlayTable.isRunning,
        trackingMode: GamePlayTable.trackingMode,
        trackingTarget: GamePlayTable.trackingTarget,
      })
      .from(GamePlayTable)
      .where(eq(GamePlayTable.gameId, gameId))
      .limit(1)

    const currentPlay = playRows[0]
    if ((currentPlay?.isRunning ?? 0) === 1) {
      return NextResponse.json({ error: '游戏已在运行中' }, { status: 400 })
    }

    const storedExePath = currentPlay?.exePath?.trim() ?? ''
    if (!inputExePath && !storedExePath) {
      return NextResponse.json(
        {
          error: '请先填写游戏可执行文件路径',
          requireExePath: true,
        },
        { status: 400 },
      )
    }

    const finalExePath = path.win32.resolve(storedExePath || inputExePath)

    const safeName = sanitizeFileName(game.name)
    const safeDate = sanitizeFileName(game.date || dayjs().format('YYYY-MM-DD'))
    const iconFileName = `${safeName}_${safeDate}.ico`

    const assetsIconDir = path.join(getAssetsDir(), 'icon')

    await fs.promises.mkdir(assetsIconDir, { recursive: true })

    const iconTargetPath = path.join(assetsIconDir, iconFileName)
    const extractedPath = await extractIconFromExe(finalExePath, iconTargetPath)
    const finalExtractedPath = path.resolve(extractedPath)
    const finalIconName = path.basename(finalExtractedPath)
    const targetInAssets = path.join(assetsIconDir, finalIconName)

    if (path.resolve(targetInAssets) !== finalExtractedPath) {
      await fs.promises.copyFile(finalExtractedPath, targetInAssets)
    }

    const iconPublicPath = `/assets/icon/${finalIconName}`
    const now = dayjs().toISOString()

    await db
      .update(GameInfoTable)
      .set({
        icon: iconPublicPath,
        updatedAt: now,
      })
      .where(eq(GameInfoTable.id, gameId))

    const { magpie, lunaTranslator, toolWarnings } = await launchToolsInPriorityOrder({ gameId })

    // 启动游戏
    const child = spawn(/*turbopackIgnore: true*/ finalExePath, [], {
      cwd: path.dirname(finalExePath),
      detached: true,
      stdio: 'ignore',
      windowsHide: false,
    })
    await new Promise<void>((resolve, reject) => {
      child.once('spawn', resolve)
      child.once('error', reject)
    })
    child.unref()

    const launchedAt = new Date().toISOString()
    const spawnedPid = child.pid ?? 0

    if (currentPlay) {
      await db
        .update(GamePlayTable)
        .set({
          exePath: finalExePath,
          isRunning: 1,
          lastLaunchedAt: launchedAt,
          trackingLastSeenAt: '',
          trackingActiveSeconds: 0,
          pid: spawnedPid,
        })
        .where(eq(GamePlayTable.id, currentPlay.id))
    } else {
      await db.insert(GamePlayTable).values({
        gameId,
        exePath: finalExePath,
        isRunning: 1,
        lastLaunchedAt: launchedAt,
        trackingLastSeenAt: '',
        trackingActiveSeconds: 0,
        pid: spawnedPid,
      })
    }

    const trackingMode = normalizeGameTrackingMode(currentPlay?.trackingMode)
    const trackingTarget = resolveEffectiveTrackingTarget(
      trackingMode,
      finalExePath,
      currentPlay?.trackingTarget ?? '',
    )
    if (trackingTarget) {
      startTrackingGame({
        gameId,
        mode: trackingMode,
        target: trackingTarget,
        launchedPid: spawnedPid,
        startedAtMs: Date.parse(launchedAt),
      })
    }

    return NextResponse.json({
      data: {
        exePath: finalExePath,
        iconPath: iconPublicPath,
        captureKey:
          spawnedPid && 'captureWindow' in payload && payload.captureWindow === true
            ? issueCaptureKey(spawnedPid)
            : undefined,
        magpie,
        lunaTranslator,
        toolWarnings,
      },
    })
  } catch (error) {
    console.error('Launch game failed:', error)
    return NextResponse.json({ error: (error as Error).message || '启动游戏失败' }, { status: 500 })
  } finally {
    releaseSaveLock?.()
    launchInProgress = false
  }
}

export { launchGame as POST }
