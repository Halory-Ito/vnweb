import { execFile } from 'node:child_process'
import { mkdtemp, readFile, readdir, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'

import { isPlatformEnabledOnServer } from '@/lib/server/platform-visibility'
import { withVideoCookie } from '@/lib/server/video-probe'
import { videoToolsDir, videoToolsStatus, withVideoProbe } from '@/lib/server/video-tools'
import { parseVideoLink } from '@/lib/video-link'

export async function POST(request: Request) {
  if (!request.headers.get('content-type')?.startsWith('application/json'))
    return new Response(null, { status: 400 })
  const video = parseVideoLink((await request.json().catch(() => null))?.url)
  if (!video) return new Response(null, { status: 400 })
  if (!(await isPlatformEnabledOnServer(video.platform, 'video-service')))
    return new Response(null, { status: 403 })
  const tools = await videoToolsStatus()
  if (!tools.supported || !tools.versions) return new Response(null, { status: 409 })
  const track = video.platform === 'bilibili' ? 'danmaku' : 'live_chat'
  const dir = await mkdtemp(path.join(tmpdir(), 'vnweb-comments-'))
  try {
    await withVideoProbe(() =>
      withVideoCookie(video.platform, async (file) => {
        await promisify(execFile)(
          path.join(videoToolsDir(), 'yt-dlp.exe'),
          [
            '--ignore-config',
            '--no-plugin-dirs',
            '--quiet',
            '--no-playlist',
            '--playlist-items',
            '1',
            '--js-runtimes',
            'node:' + process.execPath,
            ...(file ? ['--cookies', file] : []),
            '--skip-download',
            '--write-subs',
            '--sub-langs',
            track,
            '--max-filesize',
            '16M',
            '-o',
            'pv.%(ext)s',
            '--',
            video.url,
          ],
          { cwd: dir, signal: request.signal, timeout: 90000, windowsHide: true },
        )
      }),
    )
    const name = (await readdir(dir)).find(
      (n) => n === 'pv.' + track + (track === 'danmaku' ? '.xml' : '.json'),
    )
    if (!name) return new Response(null, { status: 204 })
    const file = path.join(dir, name)
    if ((await stat(file)).size > 16 * 1024 * 1024) return new Response(null, { status: 413 })
    return new Response(await readFile(file, 'utf8'), {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'private, no-store',
      },
    })
  } catch {
    return new Response(null, { status: 502 })
  } finally {
    await rm(dir, { recursive: true, force: true, maxRetries: 3 }).catch(() => undefined)
  }
}
