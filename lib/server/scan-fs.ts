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

/** 在指定目录内探测首个 .exe 可执行文件路径（不区分扩展名大小写）。 */
export async function findFirstExeInDir(dirPath: string): Promise<string> {
  try {
    const entries = await fs.readdir(/*turbopackIgnore: true*/ dirPath, {
      withFileTypes: true,
    })
    const exeEntry = entries.find(
      (entry) => entry.isFile() && path.extname(entry.name).toLowerCase() === '.exe',
    )
    return exeEntry ? path.join(dirPath, exeEntry.name) : ''
  } catch {
    return ''
  }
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

async function collectByLevel(
  root: string,
  scanLevel: number,
  excludes: string[],
  signal?: AbortSignal,
): Promise<ScanCandidate[]> {
  const targetDepth = Math.max(0, scanLevel) + 1
  const queue: Array<{ dir: string; depth: number }> = [{ dir: root, depth: 0 }]
  const candidates: ScanCandidate[] = []

  while (queue.length > 0) {
    throwIfAborted(signal)
    const current = queue.shift()
    if (!current) {
      continue
    }

    let entries
    try {
      entries = await fs.readdir(/*turbopackIgnore: true*/ current.dir, {
        withFileTypes: true,
      })
    } catch {
      continue
    }

    for (const entry of entries) {
      throwIfAborted(signal)
      if (!entry.isDirectory()) {
        continue
      }

      const fullPath = path.join(current.dir, entry.name)
      if (isExcludedDirectory(entry.name, fullPath, excludes)) {
        continue
      }

      const nextDepth = current.depth + 1
      if (nextDepth === targetDepth) {
        const exePath = await findFirstExeInDir(fullPath)
        candidates.push({
          name: entry.name,
          dirPath: fullPath,
          exePath,
        })
        continue
      }

      if (nextDepth < targetDepth) {
        queue.push({ dir: fullPath, depth: nextDepth })
      }
    }
  }

  return candidates
}

async function collectByExe(
  root: string,
  excludes: string[],
  signal?: AbortSignal,
): Promise<ScanCandidate[]> {
  const stack = [root]
  const candidates: ScanCandidate[] = []

  while (stack.length > 0) {
    throwIfAborted(signal)
    const current = stack.pop()
    if (!current) {
      continue
    }

    let entries
    try {
      entries = await fs.readdir(/*turbopackIgnore: true*/ current, {
        withFileTypes: true,
      })
    } catch {
      continue
    }

    const exeEntry = entries.find(
      (entry) => entry.isFile() && path.extname(entry.name).toLowerCase() === '.exe',
    )
    const hasSubdirs = entries.some((entry) => entry.isDirectory())
    const isRoot = normalizePathForCompare(current) === normalizePathForCompare(root)

    if (exeEntry && !isRoot) {
      candidates.push({
        name: path.basename(current),
        dirPath: current,
        exePath: path.join(current, exeEntry.name),
      })
      continue
    }

    if (exeEntry && isRoot && !hasSubdirs) {
      candidates.push({
        name: path.basename(current) || current,
        dirPath: current,
        exePath: path.join(current, exeEntry.name),
      })
      continue
    }

    for (const entry of entries) {
      throwIfAborted(signal)
      if (!entry.isDirectory()) {
        continue
      }

      const fullPath = path.join(current, entry.name)
      if (isExcludedDirectory(entry.name, fullPath, excludes)) {
        continue
      }

      stack.push(fullPath)
    }
  }

  return candidates
}

/** 按扫描模式与排除规则收集候选游戏目录列表（去重并排序）。 */
export async function collectScanCandidates(
  root: string,
  scanMode: number,
  scanLevel: number,
  excludes: string[],
  signal?: AbortSignal,
): Promise<ScanCandidate[]> {
  const rawCandidates =
    scanMode === 0
      ? await collectByLevel(root, scanLevel, excludes, signal)
      : await collectByExe(root, excludes, signal)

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
