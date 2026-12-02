import { selectDirectory } from '@/api'
import { isDesktopRuntime, pickDesktopGamePath } from '@/lib/desktop-window'
import { getProviderById } from '@/lib/providers'

import type { ScannerItem } from '../types'

export type ScanStatusTone = 'running' | 'done' | 'partial' | 'idle'

export const SCAN_PROGRESS_INDICATOR_CLASS: Record<ScanStatusTone, string> = {
  running: 'bg-sky-500/20 [&_[data-slot=progress-indicator]]:bg-sky-500',
  done: 'bg-emerald-500/20 [&_[data-slot=progress-indicator]]:bg-emerald-500',
  partial: 'bg-amber-500/20 [&_[data-slot=progress-indicator]]:bg-amber-500',
  idle: '',
}

/** 选择本地扫描目录（桌面端调用原生弹窗，Web 端调用系统目录选择接口）。 */
export async function pickScanDirectory(title = '选择扫描目录'): Promise<string | null> {
  if (isDesktopRuntime()) {
    return pickDesktopGamePath('saveDirectory')
  }
  const directory = await selectDirectory(title)
  return directory || null
}

/** 统一提取请求异常消息。 */
export function getScanErrorMessage(error: unknown, fallback: string): string {
  const err = error as {
    response?: { data?: { error?: string } }
    message?: string
  }
  return err?.response?.data?.error || err?.message || fallback
}

const CHARACTER_DOWNLOAD_PROVIDER_SET = new Set(['bangumi', 'vndb', 'ymgal'])

/** 判断指定数据源是否支持自动下载角色信息。 */
export function supportsCharacterDownload(providerId: string): boolean {
  return CHARACTER_DOWNLOAD_PROVIDER_SET.has(providerId.trim().toLowerCase())
}

/** 将数据源 ID 映射为界面展示名称。 */
export function getProviderDisplayName(providerId: string): string {
  if (providerId === 'local') return '仅扫描本地文件'
  return getProviderById(providerId)?.name ?? providerId
}

/** 计算单条扫描目录的展示状态与色调。 */
export function getScannerStatus(
  item: ScannerItem,
  isRunning: boolean,
): { label: string; tone: ScanStatusTone } {
  if (isRunning) {
    return { label: '扫描中', tone: 'running' }
  }
  const progress = item.progress ?? 0
  if (progress >= 100) {
    return { label: '已完成', tone: 'done' }
  }
  if (progress > 0) {
    return { label: '未完成', tone: 'partial' }
  }
  return { label: '未开始', tone: 'idle' }
}

/** 计算全局扫描进度与真实状态标签。 */
export function getOverallScanSummary(
  scanners: ScannerItem[],
  activeIds: Set<number>,
): { progress: number; label: string; tone: ScanStatusTone } {
  if (scanners.length === 0) {
    return { progress: 0, label: '未配置', tone: 'idle' }
  }

  const totalWeight = scanners.reduce((sum, item) => sum + Math.max(item.gameCount ?? 0, 1), 0)
  const progress =
    totalWeight === 0
      ? 0
      : Math.floor(
          scanners.reduce(
            (sum, item) => sum + (item.progress ?? 0) * Math.max(item.gameCount ?? 0, 1),
            0,
          ) / totalWeight,
        )

  if (activeIds.size > 0) {
    return { progress, label: '扫描中', tone: 'running' }
  }

  if (scanners.every((item) => (item.progress ?? 0) >= 100)) {
    return { progress: 100, label: '已完成', tone: 'done' }
  }

  if (scanners.some((item) => (item.progress ?? 0) > 0)) {
    return { progress, label: '部分完成', tone: 'partial' }
  }

  return { progress: 0, label: '待扫描', tone: 'idle' }
}
