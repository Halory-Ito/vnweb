import { execFile } from 'node:child_process'
import { mkdtemp, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'

import { readPlatformSettings, isVideoCookie } from './platform-settings'
import { videoToolsDir } from './video-tools'

export { parseVideoLink } from '@/lib/video-link'

export async function probeVideo(url: string, signal: AbortSignal) {
  const host = new URL(url).hostname
  const platform =
    host === 'www.bilibili.com' ? 'bilibili' : host === 'www.youtube.com' ? 'youtube' : null
  if (!platform) throw new Error('Unsupported video host')
  return withVideoCookie(platform, (file) => runProbe(url, signal, file))
}

export async function withVideoCookie<T>(
  platform: 'bilibili' | 'youtube',
  run: (file?: string) => Promise<T>,
) {
  const { cookie } = (await readPlatformSettings())[platform]
  if (!cookie) return run()
  if (!isVideoCookie(cookie)) throw new Error('Invalid cookie')
  const lines = cookie
    .replace(/;$/, '')
    .split(';')
    .map((pair) => '.' + platform + '.com\tTRUE\t/\tTRUE\t0\t' + pair.trim().replace('=', '\t'))
  const temp = await mkdtemp(path.join(tmpdir(), 'vnweb-probe-'))
  try {
    const file = path.join(temp, 'cookies.txt')
    await writeFile(file, ['# Netscape HTTP Cookie File', ...lines, ''].join('\n'), { mode: 0o600 })
    return await run(file)
  } finally {
    await rm(temp, { recursive: true, force: true })
  }
}

async function runProbe(url: string, signal: AbortSignal, file?: string) {
  const dir = videoToolsDir()
  const { stdout } = await promisify(execFile)(
    path.join(dir, 'yt-dlp.exe'),
    [
      '--ignore-config',
      ...(file ? ['--cookies', file] : []),
      '--no-plugin-dirs',
      '--no-playlist',
      '--playlist-items',
      '1',
      '--ffmpeg-location',
      dir,
      '--js-runtimes',
      'node:' + process.execPath,
      '--encoding',
      'utf-8',
      '--simulate',
      '--dump-json',
      '--',
      url,
    ],
    { windowsHide: true, timeout: 45000, signal, maxBuffer: 32 * 1024 * 1024 },
  )
  if (!stdout.trim()) throw new Error('No video')
  const result: unknown = JSON.parse(stdout, (key, value) => {
    if (
      /cookie|authorization|password|access_token|refresh_token|api_key|sessdata|bili_jct/i.test(
        key,
      )
    )
      return '已隐藏'
    return value
  })
  if (!result || typeof result !== 'object' || Array.isArray(result))
    throw new Error('Invalid video metadata')
  return result
}

export function videoSummary(result: Record<string, unknown>) {
  const date = String(result.upload_date ?? '')
  return {
    publishedAt: /^\d{8}$/.test(date)
      ? date.slice(0, 4) + '-' + date.slice(4, 6) + '-' + date.slice(6)
      : '',
    uploader: String(result.uploader ?? result.channel ?? ''),
    heights: videoHeights(result.formats),
    thumbnail: typeof result.thumbnail === 'string' ? result.thumbnail : '',
  }
}
function videoHeights(value: unknown) {
  if (!Array.isArray(value)) return []
  const audio = value.some((f) => f?.ext === 'm4a' && f.vcodec === 'none' && f.acodec !== 'none')
  const heights = new Set<number>()
  for (const f of value) {
    if (
      f?.ext !== 'mp4' ||
      f.has_drm ||
      !Number.isInteger(f.height) ||
      f.height <= 0 ||
      f.height > 4320 ||
      f.vcodec === 'none'
    )
      continue
    if (audio || (f.acodec && f.acodec !== 'none')) heights.add(f.height)
  }
  return [...heights].sort((a, b) => b - a)
}
