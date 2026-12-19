import AdmZip from 'adm-zip'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readFile, rename, rm, writeFile, stat, readdir } from 'node:fs/promises'
import path from 'node:path'

import { getDataServicesDir } from '@/lib/server/runtime-paths.mjs'

export const videoToolsDir = () => path.join(getDataServicesDir(), 'video-tools')
const binaries = ['yt-dlp.exe', 'ffmpeg.exe', 'ffprobe.exe']
const managedFiles = [...binaries, 'versions.txt']
const supported = process.platform === 'win32' && process.arch === 'x64'

async function installedVersions() {
  const dir = videoToolsDir()
  try {
    const files = await Promise.all(binaries.map((name) => stat(path.join(dir, name))))
    const versions = await readFile(path.join(dir, 'versions.txt'), 'utf8')
    if (files.every((file) => file.isFile() && file.size > 0)) return versions
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
  }
  return null
}

type Progress = { stage: string; downloaded: number; total: number }
const shared = globalThis as typeof globalThis & {
  vnVideoTools?: { progress: Progress | null; removing: boolean; probes: number }
}
const runtime = (shared.vnVideoTools ??= { progress: null, removing: false, probes: 0 })

export async function videoToolsStatus() {
  const versions = await installedVersions()
  const hasFiles =
    !!versions ||
    (
      await readdir(videoToolsDir()).catch((error: NodeJS.ErrnoException) => {
        if (error.code === 'ENOENT') return [] as string[]
        throw error
      })
    ).some((name) => managedFiles.includes(name))
  return {
    supported,
    customMirror,
    versions,
    hasFiles,
    progress: runtime.progress,
    removing: runtime.removing,
  }
}

export class VideoToolsBusy extends Error {}

export async function withVideoProbe<T>(run: () => Promise<T>) {
  if (runtime.removing || runtime.progress) throw new VideoToolsBusy()
  runtime.probes++
  try {
    return await run()
  } finally {
    runtime.probes--
  }
}

const sources = {
  github: '',
  mirror: 'https://gh-proxy.com/',
  custom: process.env.VNWEB_VIDEO_TOOLS_MIRROR?.trim().replace(/\/+$/, '') || '',
}
const customMirror = sources.custom.startsWith('https://')
export type DownloadSource = keyof typeof sources

const yt = {
  url: 'https://github.com/yt-dlp/yt-dlp/releases/download/2026.12.12/yt-dlp.exe',
  size: 23676803,
  digest: '4ecf269cf8d492df9a1e5c8b52658a2b531bb18cb7739045229707fa3d8c76b6',
}
const ff = {
  url: 'https://github.com/GyanD/codexffmpeg/releases/download/9.1/ffmpeg-9.1-essentials_build.zip',
  size: 119467219,
  digest: 'b9bbbb3acece000cbeec994f856649354e52c773807841e78908374b24d658fd',
}

async function download(asset: typeof yt, source: DownloadSource) {
  const progress = runtime.progress!
  progress.stage = asset === yt ? '下载 yt-dlp' : '下载 FFmpeg'
  const prefix = source === 'custom' ? sources.custom + '/' : sources[source]
  const response = await fetch(prefix + asset.url, {
    cache: 'no-store',
    signal: AbortSignal.timeout(300000),
  })
  if (!response.ok || !response.body) throw new Error('Download failed')
  const data = Buffer.allocUnsafe(asset.size)
  let offset = 0
  const reader = response.body.getReader()
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    if (offset + value.length > asset.size) {
      await reader.cancel()
      throw new Error('Oversized download')
    }
    data.set(value, offset)
    offset += value.length
    progress.downloaded += value.length
  }
  if (offset !== asset.size || createHash('sha256').update(data).digest('hex') !== asset.digest)
    throw new Error('Checksum mismatch')
  return data
}

async function install(source: DownloadSource) {
  if (!supported || (source === 'custom' && !customMirror)) throw new Error('Unsupported platform')
  if (await installedVersions()) return
  const dir = videoToolsDir()
  await mkdir(path.dirname(dir), { recursive: true })
  const temp = await mkdtemp(dir + '-')
  try {
    await writeFile(path.join(temp, binaries[0]), await download(yt, source))
    const zip = new AdmZip(await download(ff, source))
    runtime.progress!.stage = '解压并安装'
    for (const name of binaries.slice(1)) {
      const entry = zip.getEntries().find((item) => item.entryName.endsWith('/bin/' + name))
      if (!entry) throw new Error('Missing FFmpeg binary')
      await writeFile(path.join(temp, name), entry.getData())
    }
    await writeFile(path.join(temp, 'versions.txt'), 'yt-dlp 2026.12.12 · FFmpeg 9.1')
    await mkdir(dir, { recursive: true })
    for (const name of managedFiles) await rename(path.join(temp, name), path.join(dir, name))
  } finally {
    await rm(temp, { recursive: true, force: true })
  }
}

export async function installVideoTools(source: DownloadSource) {
  if (runtime.progress || runtime.removing || runtime.probes) throw new VideoToolsBusy()
  runtime.progress = { stage: '准备下载', downloaded: 0, total: yt.size + ff.size }
  try {
    await install(source)
  } finally {
    runtime.progress = null
  }
  return videoToolsStatus()
}

export async function uninstallVideoTools() {
  if (runtime.progress || runtime.removing || runtime.probes) throw new VideoToolsBusy()
  runtime.removing = true
  try {
    const dir = videoToolsDir()
    for (const name of managedFiles) {
      await rm(path.join(dir, name), { force: true })
    }
  } finally {
    runtime.removing = false
  }
  return videoToolsStatus()
}
