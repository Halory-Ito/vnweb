import { NextRequest, NextResponse } from 'next/server'

import { getCaptureShareFrame, isCaptureShareTokenValid } from '@/lib/server/capture-share'

const BOUNDARY = 'vnwebframe'

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('token')?.trim() || ''
  if (!isCaptureShareTokenValid(token)) {
    return NextResponse.json({ error: '共享未开启或口令无效' }, { status: 404 })
  }

  const encoder = new TextEncoder()
  let timer: ReturnType<typeof setInterval> | null = null
  let closed = false
  let lastFrame: Uint8Array | null = null

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const pushFrame = () => {
        if (closed) return
        if (!isCaptureShareTokenValid(token)) {
          closed = true
          if (timer) clearInterval(timer)
          controller.close()
          return
        }
        const frame = getCaptureShareFrame(token)
        if (!frame || lastFrame === frame || (controller.desiredSize ?? 0) <= 0) return
        lastFrame = frame
        controller.enqueue(
          encoder.encode(
            `--${BOUNDARY}\r\nContent-Type: image/jpeg\r\nContent-Length: ${frame.byteLength}\r\n\r\n`,
          ),
        )
        controller.enqueue(frame)
        controller.enqueue(encoder.encode('\r\n'))
      }

      timer = setInterval(pushFrame, 16)
      request.signal.addEventListener('abort', () => {
        closed = true
        if (timer) clearInterval(timer)
        try {
          controller.close()
        } catch {
          // Stream already closed.
        }
      })
    },
    cancel() {
      closed = true
      if (timer) clearInterval(timer)
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': `multipart/x-mixed-replace; boundary=${BOUNDARY}`,
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      Connection: 'keep-alive',
    },
  })
}
