import path from 'node:path'

import { getCustomCssPath, getDataSettingsDir } from '@/lib/server/runtime-paths.mjs'

export function isSafeBackupSettingsFileName(name: string): boolean {
  if (!name || name === '.' || name === '..') return false
  if (name.includes('/') || name.includes('\\')) return false
  if (name.startsWith('.')) return false
  const lower = name.toLowerCase()
  return !lower.endsWith('.bak') && !lower.endsWith('.tmp')
}

export function resolveBackupSettingsTargetPath(name: string): string {
  return name === 'custom.css' ? getCustomCssPath() : path.join(getDataSettingsDir(), name)
}
