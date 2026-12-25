import fs from 'node:fs'
import path from 'node:path'

import { readConfig } from '@/lib/server/config-rw'
import { normalizeWindowsExePath, spawnWindowsExecutable } from '@/lib/server/magpie-process'
import { captureWindowsProcessSnapshot } from '@/lib/server/windows-process-inspector'
import { normalizeLunaTranslatorSettings } from '@/lib/settings/luna-translator-settings'

import type { LunaTranslatorLaunchResult, LunaTranslatorSettings } from '@/types/luna-translator'

export async function readLunaTranslatorSettingsFromConfig(): Promise<LunaTranslatorSettings> {
  const fullConfig = await readConfig()
  const settings = (fullConfig['settings'] || {}) as Record<string, unknown>
  return normalizeLunaTranslatorSettings(settings['lunaTranslator'])
}

async function isToolRunning(exePath: string): Promise<boolean> {
  try {
    const normalizedTarget = normalizeWindowsExePath(exePath).toLowerCase()
    const targetName = normalizedTarget ? path.win32.basename(normalizedTarget).toLowerCase() : ''

    const snapshot = await captureWindowsProcessSnapshot()
    return snapshot.some((proc) => {
      const procPath = normalizeWindowsExePath(proc.executablePath).toLowerCase()
      if (normalizedTarget && procPath) {
        return procPath === normalizedTarget
      }
      return Boolean(targetName) && proc.name.trim().toLowerCase() === targetName
    })
  } catch {
    return false
  }
}

export async function launchConfiguredTool(
  settings: LunaTranslatorSettings,
  name: string,
): Promise<LunaTranslatorLaunchResult> {
  try {
    if (process.platform !== 'win32') {
      return { status: 'skipped' }
    }

    if (!settings.enabled) {
      return { status: 'disabled' }
    }

    const exePath = normalizeWindowsExePath(settings.exePath)
    if (!exePath) {
      return {
        status: 'unconfigured',
        warning: `已开启联动启动 ${name}，但尚未配置路径`,
      }
    }

    if (!path.win32.isAbsolute(exePath)) {
      return {
        status: 'failed',
        warning: `${name} 路径必须是绝对路径，请检查通用设置`,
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
        warning: `${name} 可执行文件不存在，请检查通用设置中的路径`,
      }
    }

    if (await isToolRunning(exePath)) {
      return { status: 'already_running' }
    }

    await spawnWindowsExecutable(exePath)
    return { status: 'launched' }
  } catch (error) {
    console.error('Launch tool failed:', error)
    return {
      status: 'failed',
      warning: `联动启动 ${name} 失败，请检查通用设置中的路径或权限`,
    }
  }
}
