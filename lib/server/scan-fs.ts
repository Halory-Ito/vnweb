import fs from 'node:fs/promises'
import path from 'node:path'

export type ScanCandidate = {
  name: string
  dirPath: string
  exePath: string
}

function createAbortError(): Error {
  const error = new Error('扫描已中断')
  error.name = 'AbortError'
  return error
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw createAbortError()
  }
}

/** 规范化路径用于大小写与分隔符不敏感比较。 */
export function normalizePathForCompare(targetPath: string): string {
  const trimmed = targetPath.trim()
  if (!trimmed) {
    return ''
  }
  const resolved = path.resolve(trimmed).replace(/\\/g, '/')
  if (/^[a-zA-Z]:\/$/.test(resolved)) {
    return resolved.toLowerCase()
  }
  return resolved.replace(/\/+$/, '').toLowerCase()
}

/** 解析单目录配置中的排除列表（支持逗号或换行分隔）。 */
export function parseExcludeDirs(value: string | null | undefined): string[] {
  if (!value) {
    return []
  }
  return value
    .split(/[,\r\n]+/)
    .map((item) => item.trim())
    .filter(Boolean)
}

/** 合并扫描器自身排除项与全局排除路径，按小写去重。 */
export function mergeExcludePatterns(
  scannerExcludeDirs: string | null | undefined,
  globalExcludePaths: string[],
): string[] {
  const seen = new Set<string>()
  const merged: string[] = []
  for (const item of [...parseExcludeDirs(scannerExcludeDirs), ...globalExcludePaths]) {
    const trimmed = item.trim()
    if (!trimmed) {
      continue
    }
    const key = trimmed.toLowerCase()
    if (seen.has(key)) {
      continue
    }
    seen.add(key)
    merged.push(trimmed)
  }
  return merged
}

/** 判断目标目录是否命中排除规则（目录名、完整路径或父路径前缀）。 */
export function isExcludedDirectory(
  entryName: string,
  fullPath: string,
  patterns: string[],
): boolean {
  if (patterns.length === 0) {
    return false
  }
  const lowerEntry = entryName.trim().toLowerCase()
  const normFull = normalizePathForCompare(fullPath)

  for (const pattern of patterns) {
    const trimmed = pattern.trim()
    if (!trimmed) {
      continue
    }

    if (!trimmed.includes('/') && !trimmed.includes('\\')) {
      if (lowerEntry === trimmed.toLowerCase()) {
        return true
      }
      continue
    }

    const normPattern = normalizePathForCompare(trimmed)
    if (!normPattern) {
      continue
    }
    const prefix = normPattern.endsWith('/') ? normPattern : `${normPattern}/`
    if (normFull === normPattern || normFull.startsWith(prefix)) {
      return true
    }
  }

  return false
}

/** 校验子路径是否处于根目录之内，防止路径穿越。 */
export function isSubPathInsideRoot(rootDir: string, candidatePath: string): boolean {
  const normRoot = normalizePathForCompare(rootDir)
  const normCandidate = normalizePathForCompare(candidatePath)
  if (!normRoot || !normCandidate) {
    return false
  }
  if (normCandidate === normRoot) {
    return true
  }
  const prefix = normRoot.endsWith('/') ? normRoot : `${normRoot}/`
  return normCandidate.startsWith(prefix)
}

/** 校验目录是否存在且可访问。 */
export async function isAccessibleDirectory(dirPath: string): Promise<boolean> {
  try {
    const stat = await fs.stat(/*turbopackIgnore: true*/ dirPath)
    return stat.isDirectory()
  } catch {
    return false
  }
}

/** 只接受扫描根目录下实际存在、未被排除的普通目录。 */
async function resolveScanFolder(root: string, relative: string, excludes: string[]) {
  let current = path.resolve(root)
  if (isExcludedDirectory(path.basename(current), current, excludes)) return null
  if (!relative) return current
  for (const name of relative.split('/')) {
    if (!name || name === '.' || name === '..' || /[\\:]/.test(name) || name.includes('\0'))
      return null
    const entries = await fs.readdir(/*turbopackIgnore: true*/ current, { withFileTypes: true })
    if (
      !entries.some(
        (entry) => entry.name === name && entry.isDirectory() && !entry.isSymbolicLink(),
      )
    )
      return null
    current = path.join(current, name)
    if (isExcludedDirectory(name, current, excludes)) return null
  }
  return current
}

export async function readScanFolder(root: string, relative: string, excludes: string[]) {
  const directory = await resolveScanFolder(root, relative, excludes)
  if (!directory) return null
  const entries = await fs.readdir(/*turbopackIgnore: true*/ directory, { withFileTypes: true })
  const subdirs = entries
    .filter(
      (entry) =>
        entry.isDirectory() &&
        !entry.isSymbolicLink() &&
        !isExcludedDirectory(entry.name, path.join(directory, entry.name), excludes),
    )
    .map((entry) => ({ name: entry.name, path: path.join(directory, entry.name) }))
    .sort((a, b) => a.name.localeCompare(b.name, 'zh-CN', { numeric: true }))
  const executable = entries.find(
    (entry) => entry.isFile() && path.extname(entry.name).toLowerCase() === '.exe',
  )?.name
  return { directory, subdirs, executable }
}

async function collectByExe(
  root: string,
  scanMode: number,
  excludes: string[],
  signal?: AbortSignal,
): Promise<ScanCandidate[]> {
  if (isExcludedDirectory(path.basename(root), root, excludes)) return []
  // 层级模式逐层处理，可执行文件模式沿当前分支深入。
  const pending = [root]
  let head = 0
  const candidates: ScanCandidate[] = []

  while (pending.length > head) {
    throwIfAborted(signal)
    const current = scanMode === 0 ? pending[head++] : pending.pop()
    if (!current) {
      continue
    }

    let entries
    try {
      entries = await fs.readdir(/*turbopackIgnore: true*/ current, {
        withFileTypes: true,
      })
    } catch {
      if (current === root) throw new Error('无法读取扫描目录')
      continue
    }

    const exeEntry = entries.find(
      (entry) => entry.isFile() && path.extname(entry.name).toLowerCase() === '.exe',
    )
    if (exeEntry) {
      candidates.push({
        name: path.basename(current) || current,
        dirPath: current,
        exePath: path.join(current, exeEntry.name),
      })
      continue
    }

    for (const entry of entries) {
      throwIfAborted(signal)
      if (!entry.isDirectory() || entry.isSymbolicLink()) {
        continue
      }

      const fullPath = path.join(current, entry.name)
      if (isExcludedDirectory(entry.name, fullPath, excludes)) {
        continue
      }

      pending.push(fullPath)
    }
  }

  return candidates
}

/** 按扫描模式与排除规则收集候选游戏目录列表（去重并排序）。 */
export async function collectScanCandidates(
  root: string,
  scanMode: number,
  excludes: string[],
  signal?: AbortSignal,
): Promise<ScanCandidate[]> {
  const rawCandidates = await collectByExe(root, scanMode, excludes, signal)
  const seen = new Set<string>()
  const unique: ScanCandidate[] = []
  for (const candidate of rawCandidates) {
    const key = normalizePathForCompare(candidate.dirPath)
    if (!key || seen.has(key)) {
      continue
    }
    seen.add(key)
    unique.push(candidate)
  }

  unique.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'))
  return unique
}
