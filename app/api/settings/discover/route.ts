import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

import { readConfig, updateConfigSection } from '@/lib/server/config-rw'

const updateSchema = z.object({
  noImageMode: z.boolean(),
})

type DiscoverSettings = {
  noImageMode: boolean
}

async function readDiscoverSettings(): Promise<DiscoverSettings> {
  const fullConfig = await readConfig()
  const settings = (fullConfig['settings'] || {}) as Record<string, unknown>
  const discover = (settings['discover'] || {}) as Record<string, unknown>

  return {
    noImageMode: Boolean(discover['noImageMode']),
  }
}

export async function GET() {
  try {
    const data = await readDiscoverSettings()
    return NextResponse.json({ data })
  } catch (error) {
    console.error('Get discover settings failed:', error)
    return NextResponse.json({ error: '获取发现页设置失败' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null)
    const parsed = updateSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: '设置参数无效' }, { status: 400 })
    }

    await updateConfigSection(['settings', 'discover', 'noImageMode'], parsed.data.noImageMode)
    return NextResponse.json({ data: parsed.data })
  } catch (error) {
    console.error('Update discover settings failed:', error)
    return NextResponse.json({ error: '保存发现页设置失败' }, { status: 500 })
  }
}
