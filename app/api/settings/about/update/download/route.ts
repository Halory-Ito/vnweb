import { NextResponse } from 'next/server'
import { createReadStream } from 'node:fs'
import { Readable } from 'node:stream'
import { z } from 'zod'

import { isLocalGameRequest } from '@/lib/server/game-launch-security'
import {
  cancelUpdateDownload,
  getUpdateDownloadState,
  launchUpdateInstaller,
  resolveCompletedInstallerFile,
  revealUpdateInstaller,
  startUpdateDownload,
} from '@/lib/server/update-downloader'

const sourceIdSchema = z.enum(['auto', 'custom', 'gh-proxy', 'ghfast', 'ghproxy-net', 'github'])

const actionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('start'),
    url: z.string().url(),
    version: z.string().min(1).max(64),
    sourceId: sourceIdSchema.optional(),
    force: z.boolean().optional(),
  }),
  z.object({ action: z.literal('cancel') }),
  z.object({ action: z.literal('reveal') }),
  z.object({ action: z.literal('launch') }),
])

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)

  if (searchParams.get('file') === '1') {
    const file = await resolveCompletedInstallerFile()
    if (!file) {
      return NextResponse.json({ error: '尚未下载完成或安装包不存在' }, { status: 404 })
    }
    const stream = Readable.toWeb(createReadStream(/*turbopackIgnore: true*/ file.filePath))
    return new Response(stream as ReadableStream, {
      headers: {
        'Content-Type': 'application/octet-stream',
        'Content-Length': String(file.size),
        'Content-Disposition': `attachment; filename="${file.fileName}"`,
        'Cache-Control': 'no-store',
      },
    })
  }

  const version = searchParams.get('version')
  return NextResponse.json(await getUpdateDownloadState(version))
}

export async function POST(request: Request) {
  const parsed = actionSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: '无效的下载操作参数' }, { status: 400 })
  }

  const payload = parsed.data
  try {
    if (payload.action === 'start') {
      const state = await startUpdateDownload(payload)
      return NextResponse.json(state)
    }
    if (payload.action === 'cancel') {
      const state = await cancelUpdateDownload()
      return NextResponse.json(state)
    }
    if (!isLocalGameRequest(request)) {
      return NextResponse.json({ error: '仅允许本机访问执行此操作' }, { status: 403 })
    }
    if (payload.action === 'reveal') {
      await revealUpdateInstaller()
      return NextResponse.json({ ok: true })
    }
    if (payload.action === 'launch') {
      await launchUpdateInstaller()
      return NextResponse.json({ ok: true })
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : '操作失败，请重试'
    return NextResponse.json({ error: message }, { status: 400 })
  }

  return NextResponse.json({ error: '未知操作' }, { status: 400 })
}
