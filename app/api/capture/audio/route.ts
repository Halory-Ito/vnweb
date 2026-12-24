import { z } from 'zod'

import { hasCaptureAudio, setCaptureAudio, subscribeCaptureAudio } from '@/lib/server/capture-share'
import { isLocalGameRequest } from '@/lib/server/game-launch-security'

const schema = z.union([
  z.object({ action: z.literal('configure'), enabled: z.boolean() }),
  z.object({ action: z.enum(['status', 'listen']) }),
])
export async function POST(req: Request) {
  const token = req.headers.get('x-capture-token') ?? ''
  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return new Response(null, { status: 400 })
  const data = parsed.data
  if (data.action === 'configure') {
    if (
      process.platform !== 'win32' ||
      !isLocalGameRequest(req) ||
      !setCaptureAudio(token, data.enabled)
    )
      return new Response(null, { status: 403 })
    return new Response(null, { status: 204 })
  }
  if (data.action === 'status') return Response.json({ enabled: hasCaptureAudio(token) })
  const stream = subscribeCaptureAudio(token, req.signal)
  if (!stream) return new Response(null, { status: 403 })
  return new Response(stream, {
    headers: {
      'Content-Type': 'application/octet-stream',
      'Cache-Control': 'no-store, no-transform',
      'X-Accel-Buffering': 'no',
    },
  })
}
