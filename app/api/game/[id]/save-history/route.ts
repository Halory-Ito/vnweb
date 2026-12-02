import { eq } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'
import path from 'node:path'

import { GameInfoTable, GamePlayTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import {
  doesProcessSnapshotMatchTarget,
  normalizeGameTrackingMode,
  resolveEffectiveTrackingTarget,
} from '@/lib/game-tracking'
import { readGameSaveBackupConfig } from '@/lib/server/config-rw'
import { isLocalGameRequest } from '@/lib/server/game-launch-security'
import { listGameSaveSnapshots, restoreGameSaveSnapshot } from '@/lib/server/game-save-backup'
import { tryLockGameSave } from '@/lib/server/game-save-lock'
import { ensureGameTrackingSchema } from '@/lib/server/game-tracking-schema'
import { captureWindowsProcessSnapshot } from '@/lib/server/windows-process-inspector'

type RouteContext = { params: Promise<{ id: string }> }

async function handleSaveHistory(request: NextRequest, context: RouteContext) {
  if (!isLocalGameRequest(request)) {
    return NextResponse.json({ error: '请从本机的 vnweb 页面管理存档' }, { status: 403 })
  }

  const gameId = Number((await context.params).id)
  if (!Number.isSafeInteger(gameId) || gameId < 1) {
    return NextResponse.json({ error: '无效的游戏 ID' }, { status: 400 })
  }
  const body: unknown = await request.json().catch(() => null)
  if (
    !body ||
    typeof body !== 'object' ||
    !('action' in body) ||
    (body.action !== 'list' && body.action !== 'restore')
  ) {
    return NextResponse.json({ error: '无效的存档操作' }, { status: 400 })
  }
  const restoring = body.action === 'restore'
  const snapshotId =
    body && typeof body === 'object' && 'snapshotId' in body ? body.snapshotId : null
  if (restoring && typeof snapshotId !== 'string') {
    return NextResponse.json({ error: '请选择要恢复的备份' }, { status: 400 })
  }

  const release = restoring ? tryLockGameSave(gameId) : null
  if (restoring && !release) {
    return NextResponse.json({ error: '游戏的存档或启动操作正在执行' }, { status: 409 })
  }

  try {
    await ensureGameTrackingSchema()
    const [[game], config] = await Promise.all([
      db
        .select({
          name: GameInfoTable.name,
          saveDir: GameInfoTable.saveDir,
          running: GamePlayTable.isRunning,
          exePath: GamePlayTable.exePath,
          trackingMode: GamePlayTable.trackingMode,
          trackingTarget: GamePlayTable.trackingTarget,
        })
        .from(GameInfoTable)
        .leftJoin(GamePlayTable, eq(GamePlayTable.gameId, GameInfoTable.id))
        .where(eq(GameInfoTable.id, gameId))
        .limit(1),
      readGameSaveBackupConfig(),
    ])

    if (!game) return NextResponse.json({ error: '游戏不存在' }, { status: 404 })
    const saveDir = game.saveDir?.trim()
    if (!saveDir || !path.isAbsolute(saveDir) || !config.directory.trim()) {
      return NextResponse.json({ error: '请先保存游戏存档路径和备份目录' }, { status: 400 })
    }
    if (!restoring || typeof snapshotId !== 'string') {
      const snapshots = await listGameSaveSnapshots(config.directory, gameId, game.name, saveDir)
      return NextResponse.json({ data: { snapshots, saveDir } })
    }
    if (game.running === 1) {
      return NextResponse.json({ error: '请退出游戏并结束计时后再恢复' }, { status: 409 })
    }

    const mode = normalizeGameTrackingMode(game.trackingMode)
    const target = resolveEffectiveTrackingTarget(
      mode,
      game.exePath ?? '',
      game.trackingTarget ?? '',
    )
    if (target && process.platform === 'win32') {
      const snapshot = await captureWindowsProcessSnapshot()
      if (!snapshot.length) {
        return NextResponse.json({ error: '暂时无法确认游戏是否已退出，请重试' }, { status: 503 })
      }
      if (doesProcessSnapshotMatchTarget(snapshot, { mode, target })) {
        return NextResponse.json({ error: '游戏仍在运行，请先退出游戏' }, { status: 409 })
      }
    }

    const restored = await restoreGameSaveSnapshot(
      config.directory,
      gameId,
      game.name,
      saveDir,
      snapshotId,
    )
    if (!restored) return NextResponse.json({ error: '所选备份已不存在' }, { status: 404 })
    return NextResponse.json({ data: { restored: true } })
  } catch (error) {
    console.error('[GameSaveHistory]', error)
    return NextResponse.json({ error: (error as Error).message || '存档操作失败' }, { status: 500 })
  } finally {
    release?.()
  }
}

export { handleSaveHistory as POST }
