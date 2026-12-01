import { eq } from 'drizzle-orm'
import fs from 'node:fs'
import path from 'node:path'

import { GamePlayTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import { readConfig } from '@/lib/server/config-rw'
import { ensureGameMagpieSchema } from '@/lib/server/game-magpie-schema'
import {
  isMagpieProcessRunning,
  normalizeWindowsExePath,
  spawnWindowsExecutable,
} from '@/lib/server/magpie-process'
import {
  DEFAULT_GAME_MAGPIE_CONFIG,
  normalizeGameMagpieConfig,
  normalizeMagpieSettings,
} from '@/lib/settings/magpie-settings'

import type { GameMagpieConfig, MagpieLaunchResult, MagpieSettings } from '@/types/magpie'

export { isMagpieProcessRunning, normalizeWindowsExePath, spawnWindowsExecutable }

export async function readMagpieSettingsFromConfig(): Promise<MagpieSettings> {
  const fullConfig = await readConfig()
  const settings = (fullConfig['settings'] || {}) as Record<string, unknown>
  return normalizeMagpieSettings(settings['magpie'])
}

async function readGameMagpieConfig(gameId?: number): Promise<GameMagpieConfig> {
  if (!gameId || !Number.isInteger(gameId) || gameId <= 0) {
    return { ...DEFAULT_GAME_MAGPIE_CONFIG }
  }

  await ensureGameMagpieSchema()
  const rows = await db
    .select({ magpieConfig: GamePlayTable.magpieConfig })
    .from(GamePlayTable)
    .where(eq(GamePlayTable.gameId, gameId))
    .limit(1)

  return normalizeGameMagpieConfig(rows[0]?.magpieConfig)
}

export async function launchMagpieIfEnabled(context?: {
  gameId?: number
  gameName?: string
  exePath?: string
}): Promise<MagpieLaunchResult> {
  try {
    if (process.platform !== 'win32') {
      return { status: 'skipped' }
    }

    const [settings, gameConfig] = await Promise.all([
      readMagpieSettingsFromConfig(),
      readGameMagpieConfig(context?.gameId),
    ])

    const shouldLaunch =
      gameConfig.launchMode === 'enabled'
        ? true
        : gameConfig.launchMode === 'disabled'
          ? false
          : settings.enabled

    if (!shouldLaunch) {
      return { status: 'disabled' }
    }

    const exePath = normalizeWindowsExePath(settings.exePath)
    if (!exePath) {
      return {
        status: 'unconfigured',
        warning: '已开启联动启动 Magpie，但尚未配置 Magpie 路径',
      }
    }

    if (!path.win32.isAbsolute(exePath)) {
      return {
        status: 'failed',
        warning: 'Magpie 路径必须是绝对路径，请检查通用设置',
      }
    }

    let isFile = false
    try {
      const stat = await fs.promises.stat(/*turbopackIgnore: true*/ exePath)
      isFile = stat.isFile()
    } catch {
      isFile = false
    }

    if (!isFile) {
      return {
        status: 'failed',
        warning: 'Magpie 可执行文件不存在，请检查通用设置中的路径',
      }
    }

    if (await isMagpieProcessRunning(exePath)) {
      return { status: 'already_running' }
    }

    await spawnWindowsExecutable(exePath)
    return { status: 'launched' }
  } catch (error) {
    console.error('Launch Magpie failed:', error)
    return {
      status: 'failed',
      warning: '联动启动 Magpie 失败，请检查通用设置中的路径或权限',
    }
  }
}
