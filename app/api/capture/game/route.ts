import { captureOptions } from '@/lib/server/capture-options'
import { isLocalGameRequest } from '@/lib/server/game-launch-security'
import { openGameCapture } from '@/lib/server/game-window-capture'
import { openMagpieScreen } from '@/lib/server/magpie-screen'

export async function POST(req: Request) {
  if (process.platform !== 'win32' || !isLocalGameRequest(req))
    return new Response(null, { status: 403 })
  const key = req.headers.get('x-game-capture') ?? ''
  const options = captureOptions(req.headers, key === 'magpie-screen')
  const stream =
    key === 'magpie-screen' || key === 'desktop-screen'
      ? openMagpieScreen(req.signal, options)
      : openGameCapture(key, req.signal, options)
  if (!stream) return new Response(null, { status: 410 })
  return new Response(stream, {
    headers: {
      'Content-Type': 'application/octet-stream',
      'Cache-Control': 'no-store, no-transform',
    },
  })
}
