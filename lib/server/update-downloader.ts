import { spawn } from 'node:child_process'
import { createWriteStream } from 'node:fs'
import { mkdir, readdir, rename, rm, stat } from 'node:fs/promises'
import path from 'node:path'

import { REPOSITORY } from '@/features/settings/lib/project-info'
import { getDataServicesDir } from '@/lib/server/runtime-paths.mjs'

export type UpdateDownloadSourceId =
  | 'auto'
  | 'custom'
  | 'gh-proxy'
  | 'ghfast'
  | 'ghproxy-net'
  | 'github'

export type UpdateDownloadSourceOption = {
  id: UpdateDownloadSourceId
  label: string
}

export type UpdateDownloadState = {
  status: 'idle' | 'downloading' | 'completed' | 'error' | 'cancelled'
  version: string | null
  fileName: string | null
  filePath: string | null
  downloaded: number
  total: number
  speedBps: number
  sourceId: UpdateDownloadSourceId
  activeSourceLabel: string | null
  attempt: number
  totalAttempts: number
  error: string | null
  isWindows: boolean
  sources: UpdateDownloadSourceOption[]
}

type ProxyCandidate = {
  id: Exclude<UpdateDownloadSourceId, 'auto'>
  label: string
  prefix: string
}

type RuntimeDownload = {
  status: UpdateDownloadState['status']
  version: string | null
  fileName: string | null
  filePath: string | null
  downloaded: number
  total: number
  speedBps: number
  sourceId: UpdateDownloadSourceId
  activeSourceLabel: string | null
  attempt: number
  totalAttempts: number
  error: string | null
  abortController: AbortController | null
}

const RELEASE_ASSET_PREFIX = `https://github.com/${REPOSITORY}/releases/download/`
const INSTALLER_NAME_PATTERN = /^vnweb_[0-9A-Za-z._-]+_x64-setup\.exe$/
const MIN_VALID_INSTALLER_BYTES = 1024 * 1024
const CONNECT_TIMEOUT_MS = 20_000
const IDLE_CHUNK_TIMEOUT_MS = 30_000

const customProxyUrl = (
  process.env.VNWEB_GITHUB_PROXY ??
  process.env.VNWEB_VIDEO_TOOLS_MIRROR ??
  ''
)
  .trim()
  .replace(/\/+$/, '')

const hasCustomProxy = customProxyUrl.startsWith('https://')

const BASE_CANDIDATES: ProxyCandidate[] = [
  ...(hasCustomProxy
    ? [{ id: 'custom' as const, label: '自定义加速代理', prefix: `${customProxyUrl}/` }]
    : []),
  { id: 'gh-proxy', label: '加速代理 · gh-proxy.com', prefix: 'https://gh-proxy.com/' },
  { id: 'ghfast', label: '加速代理 · ghfast.top', prefix: 'https://ghfast.top/' },
  { id: 'ghproxy-net', label: '加速代理 · ghproxy.net', prefix: 'https://ghproxy.net/' },
  { id: 'github', label: 'GitHub 直连', prefix: '' },
]

const shared = globalThis as typeof globalThis & { __vnwebUpdateDownload?: RuntimeDownload }
const runtime: RuntimeDownload = (shared.__vnwebUpdateDownload ??= {
  status: 'idle',
  version: null,
  fileName: null,
  filePath: null,
  downloaded: 0,
  total: 0,
  speedBps: 0,
  sourceId: 'auto',
  activeSourceLabel: null,
  attempt: 0,
  totalAttempts: 0,
  error: null,
  abortController: null,
})

export function getUpdatesDir(): string {
  return path.join(/*turbopackIgnore: true*/ getDataServicesDir(), 'updates')
}

export function getAvailableUpdateSources(): UpdateDownloadSourceOption[] {
  return [
    { id: 'auto', label: '自动（优先 GitHub 加速代理）' },
    ...BASE_CANDIDATES.map(({ id, label }) => ({ id, label })),
  ]
}

export function validateReleaseDownloadUrl(
  rawUrl: string,
): { url: string; fileName: string } | null {
  try {
    const parsed = new URL(rawUrl.trim())
    if (parsed.protocol !== 'https:' || parsed.hostname !== 'github.com') return null
    const full = parsed.toString()
    if (!full.startsWith(RELEASE_ASSET_PREFIX)) return null
    const fileName = path.posix.basename(parsed.pathname)
    if (!INSTALLER_NAME_PATTERN.test(fileName)) return null
    return { url: full, fileName }
  } catch {
    return null
  }
}

function resolveCandidates(sourceId: UpdateDownloadSourceId): ProxyCandidate[] {
  if (sourceId === 'auto') return BASE_CANDIDATES
  const matched = BASE_CANDIDATES.find((item) => item.id === sourceId)
  return matched ? [matched] : BASE_CANDIDATES
}

async function detectCachedInstaller(version?: string | null): Promise<{
  fileName: string
  filePath: string
  size: number
} | null> {
  try {
    const dir = getUpdatesDir()
    const entries = await readdir(/*turbopackIgnore: true*/ dir)
    const cleanVersion = version?.replace(/^v/i, '')
    const expectedName = cleanVersion ? `vnweb_${cleanVersion}_x64-setup.exe` : null
    const candidateName = expectedName
      ? entries.find((name) => name === expectedName)
      : entries.find((name) => INSTALLER_NAME_PATTERN.test(name))
    if (!candidateName) return null
    const target = path.join(/*turbopackIgnore: true*/ dir, candidateName)
    const info = await stat(/*turbopackIgnore: true*/ target)
    if (!info.isFile() || info.size < MIN_VALID_INSTALLER_BYTES) return null
    return { fileName: candidateName, filePath: target, size: info.size }
  } catch {
    return null
  }
}

export async function getUpdateDownloadState(
  version?: string | null,
): Promise<UpdateDownloadState> {
  if (runtime.status === 'idle' && version) {
    const cached = await detectCachedInstaller(version)
    if (cached) {
      runtime.status = 'completed'
      runtime.version = version
      runtime.fileName = cached.fileName
      runtime.filePath = cached.filePath
      runtime.downloaded = cached.size
      runtime.total = cached.size
      runtime.speedBps = 0
      runtime.activeSourceLabel = '本地已缓存'
    }
  }

  return {
    status: runtime.status,
    version: runtime.version,
    fileName: runtime.fileName,
    filePath: runtime.status === 'completed' ? runtime.filePath : null,
    downloaded: runtime.downloaded,
    total: runtime.total,
    speedBps: runtime.speedBps,
    sourceId: runtime.sourceId,
    activeSourceLabel: runtime.activeSourceLabel,
    attempt: runtime.attempt,
    totalAttempts: runtime.totalAttempts,
    error: runtime.error,
    isWindows: process.platform === 'win32',
    sources: getAvailableUpdateSources(),
  }
}

async function readWithTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('下载流响应超时')), timeoutMs)
      }),
    ])
  } finally {
    if (timer) clearTimeout(timer)
  }
}

async function downloadFromCandidate(
  candidate: ProxyCandidate,
  targetUrl: string,
  partPath: string,
  controller: AbortController,
): Promise<{ totalBytes: number }> {
  const fetchSignal = AbortSignal.any([controller.signal, AbortSignal.timeout(CONNECT_TIMEOUT_MS)])
  const response = await fetch(`${candidate.prefix}${targetUrl}`, {
    cache: 'no-store',
    redirect: 'follow',
    signal: fetchSignal,
    headers: { 'User-Agent': 'vnweb-updater' },
  })
  if (!response.ok || !response.body) {
    throw new Error(`HTTP ${response.status}`)
  }

  const contentType = (response.headers.get('content-type') ?? '').toLowerCase()
  if (contentType.includes('text/html')) {
    throw new Error('代理返回了网页而非安装包')
  }

  const headerTotal = Number(response.headers.get('content-length') ?? '0')
  runtime.total = Number.isFinite(headerTotal) && headerTotal > 0 ? headerTotal : 0
  runtime.downloaded = 0
  runtime.speedBps = 0

  const reader = response.body.getReader()
  const stream = createWriteStream(/*turbopackIgnore: true*/ partPath)
  let checkedHeader = false
  let lastSampleTime = Date.now()
  let lastSampleBytes = 0

  try {
    while (true) {
      if (controller.signal.aborted) {
        await reader.cancel().catch(() => undefined)
        throw new Error('ABORTED')
      }
      const { done, value } = await readWithTimeout(reader.read(), IDLE_CHUNK_TIMEOUT_MS)
      if (done) break
      if (!value || value.length === 0) continue

      if (!checkedHeader) {
        checkedHeader = true
        // Windows NSIS 安装包必须以 PE 魔数 "MZ" 开头
        if (value.length >= 2 && (value[0] !== 0x4d || value[1] !== 0x5a)) {
          await reader.cancel().catch(() => undefined)
          throw new Error('文件校验失败，不是有效的 Windows 安装包')
        }
      }

      if (!stream.write(value)) {
        await new Promise<void>((resolve, reject) => {
          stream.once('drain', resolve)
          stream.once('error', reject)
        })
      }

      runtime.downloaded += value.length
      const now = Date.now()
      const elapsedMs = now - lastSampleTime
      if (elapsedMs >= 350) {
        const instantSpeed = ((runtime.downloaded - lastSampleBytes) * 1000) / elapsedMs
        runtime.speedBps =
          runtime.speedBps > 0
            ? Math.round(runtime.speedBps * 0.6 + instantSpeed * 0.4)
            : Math.round(instantSpeed)
        lastSampleTime = now
        lastSampleBytes = runtime.downloaded
      }
    }

    await new Promise<void>((resolve, reject) => {
      stream.end((err?: Error | null) => (err ? reject(err) : resolve()))
    })
  } catch (error) {
    stream.destroy()
    await rm(/*turbopackIgnore: true*/ partPath, { force: true }).catch(() => undefined)
    throw error
  }

  if (runtime.downloaded < MIN_VALID_INSTALLER_BYTES) {
    await rm(/*turbopackIgnore: true*/ partPath, { force: true }).catch(() => undefined)
    throw new Error('下载文件不完整')
  }

  if (runtime.total > 0 && runtime.downloaded !== runtime.total) {
    await rm(/*turbopackIgnore: true*/ partPath, { force: true }).catch(() => undefined)
    throw new Error('文件大小与响应头不一致')
  }

  return { totalBytes: runtime.downloaded }
}

async function runDownloadPipeline(
  url: string,
  fileName: string,
  version: string,
  sourceId: UpdateDownloadSourceId,
  controller: AbortController,
) {
  const dir = getUpdatesDir()
  await mkdir(/*turbopackIgnore: true*/ dir, { recursive: true })
  const finalPath = path.join(/*turbopackIgnore: true*/ dir, fileName)
  const partPath = `${finalPath}.part`
  await rm(/*turbopackIgnore: true*/ partPath, { force: true }).catch(() => undefined)

  const candidates = resolveCandidates(sourceId)
  runtime.totalAttempts = candidates.length
  let lastError = '所有下载线路均不可用，请稍后重试'

  for (let idx = 0; idx < candidates.length; idx++) {
    if (controller.signal.aborted) break
    const candidate = candidates[idx]
    runtime.attempt = idx + 1
    runtime.activeSourceLabel = candidate.label
    runtime.downloaded = 0
    runtime.total = 0
    runtime.speedBps = 0

    try {
      const { totalBytes } = await downloadFromCandidate(candidate, url, partPath, controller)
      await rm(/*turbopackIgnore: true*/ finalPath, { force: true }).catch(() => undefined)
      await rename(/*turbopackIgnore: true*/ partPath, /*turbopackIgnore: true*/ finalPath)
      runtime.status = 'completed'
      runtime.version = version
      runtime.fileName = fileName
      runtime.filePath = finalPath
      runtime.downloaded = totalBytes
      runtime.total = totalBytes
      runtime.speedBps = 0
      runtime.error = null
      runtime.abortController = null
      return
    } catch (error) {
      if (controller.signal.aborted || (error instanceof Error && error.message === 'ABORTED')) {
        runtime.status = 'cancelled'
        runtime.speedBps = 0
        runtime.error = null
        runtime.abortController = null
        return
      }
      lastError =
        error instanceof Error
          ? `${candidate.label}：${error.message}`
          : `${candidate.label} 下载失败`
    }
  }

  if (controller.signal.aborted) {
    runtime.status = 'cancelled'
    runtime.error = null
  } else {
    runtime.status = 'error'
    runtime.error = lastError
  }
  runtime.speedBps = 0
  runtime.abortController = null
}

export async function startUpdateDownload(params: {
  url: string
  version: string
  sourceId?: UpdateDownloadSourceId
  force?: boolean
}): Promise<UpdateDownloadState> {
  if (runtime.status === 'downloading') {
    return getUpdateDownloadState(params.version)
  }

  const verified = validateReleaseDownloadUrl(params.url)
  if (!verified) {
    throw new Error('无效的官方发布安装包地址')
  }

  const sourceId = params.sourceId ?? 'auto'
  if (!params.force) {
    const cached = await detectCachedInstaller(params.version)
    if (cached && cached.fileName === verified.fileName) {
      runtime.status = 'completed'
      runtime.version = params.version
      runtime.fileName = cached.fileName
      runtime.filePath = cached.filePath
      runtime.downloaded = cached.size
      runtime.total = cached.size
      runtime.speedBps = 0
      runtime.sourceId = sourceId
      runtime.activeSourceLabel = '本地已缓存'
      runtime.error = null
      return getUpdateDownloadState(params.version)
    }
  }

  const controller = new AbortController()
  runtime.status = 'downloading'
  runtime.version = params.version
  runtime.fileName = verified.fileName
  runtime.filePath = null
  runtime.downloaded = 0
  runtime.total = 0
  runtime.speedBps = 0
  runtime.sourceId = sourceId
  runtime.activeSourceLabel = null
  runtime.attempt = 0
  runtime.totalAttempts = 0
  runtime.error = null
  runtime.abortController = controller

  void runDownloadPipeline(verified.url, verified.fileName, params.version, sourceId, controller)
  return getUpdateDownloadState(params.version)
}

export async function cancelUpdateDownload(): Promise<UpdateDownloadState> {
  if (runtime.status === 'downloading' && runtime.abortController) {
    runtime.abortController.abort()
    runtime.status = 'cancelled'
    runtime.speedBps = 0
    runtime.error = null
  }
  return getUpdateDownloadState()
}

export async function resolveCompletedInstallerFile(): Promise<{
  filePath: string
  fileName: string
  size: number
} | null> {
  const filePath = runtime.filePath
  const fileName = runtime.fileName
  if (runtime.status !== 'completed' || !filePath || !fileName) return null
  const normalizedDir = path.resolve(getUpdatesDir())
  const resolved = path.resolve(filePath)
  if (!resolved.startsWith(normalizedDir + path.sep)) return null
  try {
    const info = await stat(/*turbopackIgnore: true*/ resolved)
    if (!info.isFile() || info.size < MIN_VALID_INSTALLER_BYTES) return null
    return { filePath: resolved, fileName, size: info.size }
  } catch {
    return null
  }
}

export async function revealUpdateInstaller(): Promise<void> {
  if (process.platform !== 'win32') throw new Error('仅支持在 Windows 上打开目录')
  const file = await resolveCompletedInstallerFile()
  if (!file) throw new Error('未找到已下载的安装包')
  const child = spawn('explorer.exe', [`/select,${file.filePath}`], {
    detached: true,
    stdio: 'ignore',
    windowsHide: true,
  })
  child.unref()
}

export async function launchUpdateInstaller(): Promise<void> {
  if (process.platform !== 'win32') throw new Error('仅支持在 Windows 上运行安装程序')
  const file = await resolveCompletedInstallerFile()
  if (!file) throw new Error('未找到已下载的安装包')
  // 经由 explorer.exe 交给系统外壳启动，脱离桌面端 Job Object 托管，确保应用退出后安装程序继续运行
  const child = spawn('explorer.exe', [file.filePath], {
    detached: true,
    stdio: 'ignore',
    windowsHide: true,
  })
  child.unref()
}
