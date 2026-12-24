import { NextResponse } from 'next/server'
import { z } from 'zod'

import { listCaptureWindows } from '@/lib/server/capture-mouse'
import { configureMouse, sendMouse, isCaptureOwner } from '@/lib/server/capture-share'
import { isLocalGameRequest } from '@/lib/server/game-launch-security'

const schema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('inset'),
    label: z.string().max(2048),
    width: z.number().positive(),
    height: z.number().positive(),
  }),
  z.object({ action: z.literal('windows') }),
  z.object({
    action: z.literal('configure'),
    enabled: z.boolean(),
    target: z
      .string()
      .regex(/^[1-9]\d{0,17}:[1-9]\d{0,9}$/)
      .optional(),
  }),
  z.object({
    action: z.enum(['check', 'move', 'left', 'doubleLeft', 'right']),
    x: z.number().min(0).max(1),
    y: z.number().min(0).max(1),
  }),
])
export async function POST(req: Request) {
  const token = req.headers.get('x-capture-token') ?? ''
  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return new NextResponse(null, { status: 400 })
  const data = parsed.data
  if (data.action === 'inset') {
    if (process.platform !== 'win32' || !isLocalGameRequest(req))
      return new NextResponse(null, { status: 403 })
    try {
      const windows = (await listCaptureWindows()).filter(
        (w) => w.width > 0 && w.height > 0 && w.top < w.height,
      )
      const named = windows.filter((w) => w.title.trim() === data.label.trim())
      const candidates = named.length
        ? named
        : windows.filter((w) => w.width === data.width && w.height === data.height)
      const w = candidates.length === 1 ? candidates[0] : undefined
      const top =
        w && Math.abs(w.width / w.height - data.width / data.height) < 0.01
          ? Math.round((w.top * data.height) / w.height)
          : null
      return NextResponse.json({ top })
    } catch {
      return new NextResponse(null, { status: 503 })
    }
  }
  if (data.action === 'windows') {
    if (process.platform !== 'win32' || !isLocalGameRequest(req) || !isCaptureOwner(token))
      return new NextResponse(null, { status: 403 })
    try {
      return NextResponse.json(await listCaptureWindows(), {
        headers: { 'Cache-Control': 'no-store' },
      })
    } catch {
      return new NextResponse(null, { status: 503 })
    }
  }
  if (data.action === 'configure') {
    if (process.platform !== 'win32')
      return NextResponse.json({ error: '鼠标控制需要 Windows 主机' }, { status: 501 })
    if (!isLocalGameRequest(req))
      return NextResponse.json(
        { error: '请在主机通过 localhost 或桌面端开启共享' },
        { status: 403 },
      )
    if (!isCaptureOwner(token))
      return NextResponse.json({ error: '共享已结束，请重新开启共享' }, { status: 410 })
    if (!(await configureMouse(token, data.enabled, data.target)))
      return NextResponse.json({ error: '鼠标服务正在重连' }, { status: 503 })
    return new NextResponse(null, { status: 204 })
  }
  const result = await sendMouse(token, data.action, data.x, data.y)
  if (result === 'ok') return new NextResponse(null, { status: 204 })
  const errors = {
    blocked: [409, '鼠标操作未完成，请确认游戏已在前台且未被遮挡'],
    expired: [410, '共享链接已失效，请打开最新的共享地址'],
    stale: [409, '画面传输中断，恢复后将自动重连'],
    disabled: [403, '共享端已关闭鼠标控制'],
    unavailable: [503, '鼠标服务正在连接，请稍候'],
  } as const
  const [status, error] = errors[result]
  return NextResponse.json({ error }, { status })
}
