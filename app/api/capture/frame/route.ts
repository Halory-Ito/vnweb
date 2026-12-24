import { NextRequest, NextResponse } from 'next/server'

import {
  getCaptureShareFrame,
  isCaptureOwner,
  isCaptureShareTokenValid,
  setCaptureShareFrame,
} from '@/lib/server/capture-share'

const MAX_FRAME_BYTES = 8 * 1024 * 1024

function readToken(request: NextRequest) {
  return (
    request.headers.get('x-capture-token')?.trim() ||
    request.nextUrl.searchParams.get('token') ||
    ''
  )
}

function isJpeg(bytes: Uint8Array) {
  return bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
}

export async function GET(request: NextRequest) {
  const token = readToken(request)
  if (!isCaptureShareTokenValid(token)) {
    return NextResponse.json({ error: '共享未开启或口令无效' }, { status: 404 })
  }
  const frame = getCaptureShareFrame(token)
  if (!frame) return new NextResponse(null, { status: 204 })
  return new NextResponse(Buffer.from(frame), {
    headers: {
      'Content-Type': 'image/jpeg',
      'Cache-Control': 'no-store',
    },
  })
}

export async function POST(request: NextRequest) {
  const token = readToken(request)
  if (!isCaptureOwner(token)) return new NextResponse(null, { status: 403 })
  const buffer = new Uint8Array(await request.arrayBuffer())
  if (buffer.byteLength === 0 || buffer.byteLength > MAX_FRAME_BYTES || !isJpeg(buffer)) {
    return NextResponse.json({ error: '无效的捕获画面' }, { status: 400 })
  }
  const top = Number(request.headers.get('x-capture-top'))
  if (!Number.isFinite(top) || top < 0 || top >= 1) return new NextResponse(null, { status: 400 })
  if (!setCaptureShareFrame(token, buffer, top)) {
    return NextResponse.json({ error: '共享未开启或口令无效' }, { status: 404 })
  }
  return NextResponse.json({ data: { updated: true } })
}
