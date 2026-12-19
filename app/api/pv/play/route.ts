import { execFile } from 'node:child_process'
import { createReadStream } from 'node:fs'
import { mkdtemp, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { Readable } from 'node:stream'
import { promisify } from 'node:util'

import { isPlatformEnabledOnServer } from '@/lib/server/platform-visibility'
import { withVideoCookie } from '@/lib/server/video-probe'
import { videoToolsDir, videoToolsStatus, withVideoProbe } from '@/lib/server/video-tools'
import { parseVideoLink } from '@/lib/video-link'

export async function POST(request: Request) {
  if (!request.headers.get('content-type')?.startsWith('application/json'))
    return new Response(null, { status: 400 })
  const body = await request.json().catch(() => null)
  const video = parseVideoLink(body?.url)
  const height = body?.height ?? 0
  if (!Number.isInteger(height) || height < 0 || height > 4320)
    return new Response(null, { status: 400 })
  const filter = height ? `[height=${height}]` : '[height<=1080]'
  if (!video) return new Response(null, { status: 400 })
  if (!(await isPlatformEnabledOnServer(video.platform, 'video-service')))
    return new Response(null, { status: 403 })
  const tools = await videoToolsStatus()
  if (!tools.supported || !tools.versions) return new Response(null, { status: 409 })
  const dir = await mkdtemp(path.join(tmpdir(), 'vnweb-pv-'))
  const cleanup = () =>
    rm(dir, { recursive: true, force: true, maxRetries: 3 }).catch(() => undefined)
  try {
    await withVideoProbe(() =>
      withVideoCookie(video.platform, async (file) => {
        await promisify(execFile)(
          path.join(videoToolsDir(), 'yt-dlp.exe'),
          [
            '--ignore-config',
            '--no-plugin-dirs',
            '--no-playlist',
            '--playlist-items',
            '1',
            '--quiet',
            '--no-progress',
            '--ffmpeg-location',
            videoToolsDir(),
            '--js-runtimes',
            'node:' + process.execPath,
            ...(file ? ['--cookies', file] : []),
            '--max-filesize',
            '500M',
            '-f',
            `bv[ext=mp4][vcodec^=avc1]${filter}+ba[ext=m4a]/b[ext=mp4]${filter}/bv[ext=mp4]${filter}+ba[ext=m4a]`,
            '--merge-output-format',
            'mp4',
            '-o',
            'video.%(ext)s',
            '--',
            video.url,
          ],
          { cwd: dir, windowsHide: true, signal: request.signal, timeout: 180000 },
        )
      }),
    )
    const filename = path.join(dir, 'video.mp4')
    const { size } = await stat(filename)
    if (size > 500 * 1024 * 1024) {
      await cleanup()
      return new Response(null, { status: 413 })
    }
    const stream = createReadStream(filename, { signal: request.signal })
    stream.once('close', () => void cleanup())
    return new Response(Readable.toWeb(stream) as ReadableStream, {
      headers: {
        'Content-Type': 'video/mp4',
        'Content-Length': String(size),
        'Cache-Control': 'private, no-store',
      },
    })
  } catch {
    await cleanup()
    return new Response(null, { status: 502 })
  }
}
