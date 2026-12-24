import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

import { cleanBindings } from '@/features/capture/lib/capture-hotkeys'
import { resolveRuntimePort } from '@/lib/server/app-settings-store'
import { listCaptureWindows } from '@/lib/server/capture-mouse'
import {
  configureMouse,
  setCaptureAudio,
  getCaptureShareStatus,
  isCaptureOwner,
  startCaptureShare,
  stopCaptureShare,
} from '@/lib/server/capture-share'
import { isLocalGameRequest } from '@/lib/server/game-launch-security'
import { resolveLanAccessUrls } from '@/lib/server/lan-addresses'

const actionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('start'),
    bindings: z.array(z.object({ name: z.string().max(24), combo: z.string().max(40) })).optional(),
    desktop: z.boolean().optional(),
    mouse: z.boolean().default(true),
    windowMode: z.boolean().default(true),
    audio: z.boolean().default(false),
    monitor: z.array(z.number().min(0).max(1)).length(4).optional(),
    reference: z
      .string()
      .regex(/^[1-9]\d{0,17}:[1-9]\d{0,9}$/)
      .optional(),
    label: z.string().max(2048).optional(),
  }),
  z.object({ action: z.literal('stop'), token: z.string().uuid() }),
])

function buildShareUrls(req: NextRequest, token: string) {
  const port =
    resolveRuntimePort(req) ??
    (Number(req.nextUrl.port) || (req.nextUrl.protocol === 'https:' ? 443 : 80))
  const lanUrls = resolveLanAccessUrls(port).map(
    (base) => `${base}/capture/live?token=${encodeURIComponent(token)}`,
  )
  if (lanUrls.length > 0) return lanUrls
  return [`${req.nextUrl.origin}/capture/live?token=${encodeURIComponent(token)}`]
}

export async function GET() {
  return NextResponse.json({ data: getCaptureShareStatus() })
}

export async function POST(request: NextRequest) {
  const parsed = actionSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: '无效的共享操作' }, { status: 400 })
  }

  if (parsed.data.action === 'stop') {
    if (!isCaptureOwner(parsed.data.token)) {
      return NextResponse.json({ error: '共享已结束' }, { status: 404 })
    }
    stopCaptureShare(parsed.data.token)
    return NextResponse.json({ data: getCaptureShareStatus() })
  }

  const desktop = Boolean(
    parsed.data.desktop && process.platform === 'win32' && isLocalGameRequest(request),
  )
  let reference = desktop ? parsed.data.reference : undefined
  const label = parsed.data.label?.trim()
  if (desktop && !reference && label) {
    const windows = await listCaptureWindows().catch(() => [])
    const matches = windows.filter((item) => item.title.trim() === label)
    if (matches.length === 1) reference = matches[0].id
  }
  const { token, owner } = startCaptureShare(
    reference,
    desktop && !parsed.data.reference && parsed.data.label !== undefined,
    desktop && !reference ? parsed.data.monitor : undefined,
    desktop ? cleanBindings(parsed.data.bindings) : [],
  )
  const mouse = desktop && parsed.data.mouse
  const windowMode = parsed.data.windowMode
  const needsTarget = mouse && windowMode && parsed.data.label !== undefined && !reference
  if (desktop && parsed.data.audio) setCaptureAudio(owner, true)
  if (mouse && !needsTarget) await configureMouse(owner, true, windowMode ? reference : undefined)
  return NextResponse.json({
    data: {
      ...getCaptureShareStatus(),
      token: owner,
      desktop,
      needsTarget,
      windowMode: windowMode && Boolean(reference),
      urls: buildShareUrls(request, token),
    },
  })
}
