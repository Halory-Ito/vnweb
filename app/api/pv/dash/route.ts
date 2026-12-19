import { isPlatformEnabledOnServer } from '@/lib/server/platform-visibility'
import { createDashSession, getSession, readRange } from '@/lib/server/pv-dash'
import { videoToolsStatus } from '@/lib/server/video-tools'
import { parseVideoLink } from '@/lib/video-link'

const headers = { 'Cache-Control': 'private, no-store' }
export async function POST(request: Request) {
  if (!request.headers.get('content-type')?.startsWith('application/json'))
    return new Response(null, { status: 400 })
  const video = parseVideoLink((await request.json().catch(() => null))?.url)
  if (!video) return new Response(null, { status: 400 })
  if (!(await isPlatformEnabledOnServer(video.platform, 'video-service')))
    return new Response(null, { status: 403 })
  const tools = await videoToolsStatus()
  if (!tools.supported || !tools.versions) return new Response(null, { status: 409 })
  try {
    const session = await createDashSession(video, request.signal)
    return Response.json(session, { headers })
  } catch {
    return new Response(null, { status: 502 })
  }
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams
  const session = getSession(params.get('id') ?? '')
  if (!session) return new Response(null, { status: 410 })
  if (!params.has('track'))
    return new Response(session.xml, {
      headers: { ...headers, 'Content-Type': 'application/dash+xml' },
    })
  const track = session.tracks[Number(params.get('track'))]
  const range = request.headers.get('range') ?? ''
  const match = /^bytes=(\d+)-(\d+)$/.exec(range)
  if (
    !track ||
    !match ||
    Number(match[2]) < Number(match[1]) ||
    Number(match[2]) - Number(match[1]) > 64 * 1024 * 1024
  )
    return new Response(null, { status: 416 })
  try {
    const response = await readRange(
      track,
      range,
      AbortSignal.any([request.signal, AbortSignal.timeout(60000)]),
    )
    const contentRange = response.headers.get('content-range')
    if (response.status !== 206 || !contentRange?.startsWith('bytes ' + match[1] + '-')) {
      await response.body?.cancel()
      return new Response(null, { status: 502 })
    }
    const output = new Headers({
      ...headers,
      'Content-Type': track.height ? 'video/mp4' : 'audio/mp4',
      'Accept-Ranges': 'bytes',
      'Content-Range': contentRange,
    })
    const length = response.headers.get('content-length')
    if (length) output.set('Content-Length', length)
    return new Response(response.body, { status: 206, headers: output })
  } catch {
    return new Response(null, { status: 502 })
  }
}
