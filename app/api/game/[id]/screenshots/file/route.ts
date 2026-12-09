import { NextRequest, NextResponse } from 'next/server'
import fs from 'node:fs'

import { getScreenshotMimeType, resolveScreenshotFilePath } from '@/lib/server/game-screenshots'

function toWebStream(stream: fs.ReadStream): ReadableStream<Uint8Array> {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false
      stream.on('data', (chunk) => {
        if (closed) return
        controller.enqueue(typeof chunk === 'string' ? Buffer.from(chunk) : new Uint8Array(chunk))
      })
      stream.on('end', () => {
        if (closed) return
        closed = true
        controller.close()
      })
      stream.on('error', (error) => {
        if (closed) return
        closed = true
        controller.error(error)
      })
    },
    cancel() {
      stream.destroy()
    },
  })
}

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params
    const gameId = Number(id)
    if (!Number.isInteger(gameId) || gameId <= 0) {
      return new NextResponse('Invalid game id', { status: 400 })
    }

    const relativePath = request.nextUrl.searchParams.get('path') ?? ''
    const filePath = await resolveScreenshotFilePath(relativePath)
    if (!filePath) {
      return new NextResponse('File not found', { status: 404 })
    }

    const stat = await fs.promises.stat(/*turbopackIgnore: true*/ filePath)
    const mimeType = getScreenshotMimeType(filePath)
    const stream = fs.createReadStream(/*turbopackIgnore: true*/ filePath)

    return new NextResponse(toWebStream(stream), {
      status: 200,
      headers: {
        'Content-Type': mimeType,
        'Content-Length': String(stat.size),
        'Cache-Control': 'private, max-age=3600',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  } catch (error) {
    console.error('Serve game screenshot file failed:', error)
    return new NextResponse('Internal Server Error', { status: 500 })
  }
}
