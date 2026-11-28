import { readConfig, updateConfigSection } from '@/lib/server/config-rw'

export type ScanGlobalSettings = {
  excludePaths: string[]
}

/** 规范化排除路径列表：过滤非字符串、去空白并按小写路径去重。 */
export function normalizeExcludePaths(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return []
  }

  const seen = new Set<string>()
  const result: string[] = []
  for (const item of value) {
    if (typeof item !== 'string') {
      continue
    }
    const trimmed = item.trim()
    if (!trimmed) {
      continue
    }
    const key = trimmed.toLowerCase()
    if (seen.has(key)) {
      continue
    }
    seen.add(key)
    result.push(trimmed)
  }
  return result
}

/** 读取全局扫描设置（落盘于 data/settings/general.json）。 */
export async function readScanSettings(): Promise<ScanGlobalSettings> {
  const config = await readConfig()
  const settings = (config['settings'] ?? {}) as Record<string, unknown>
  const scan = (settings['scan'] ?? {}) as Record<string, unknown>
  return {
    excludePaths: normalizeExcludePaths(scan['excludePaths']),
  }
}

/** 持久化全局扫描设置到 data/settings/general.json。 */
export async function writeScanSettings(settings: ScanGlobalSettings): Promise<ScanGlobalSettings> {
  const normalized: ScanGlobalSettings = {
    excludePaths: normalizeExcludePaths(settings.excludePaths),
  }
  await updateConfigSection(['settings', 'scan'], normalized)
  return normalized
}
