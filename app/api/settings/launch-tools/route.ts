import { NextRequest, NextResponse } from 'next/server'

import { readConfig, updateGeneralSettings } from '@/lib/server/config-rw'
import { changeTools, getTools, InvalidTool } from '@/lib/server/launch-tool-config'

export async function GET() {
  try {
    const { settings } = await readConfig()
    return NextResponse.json({ data: getTools(settings as Record<string, unknown>) })
  } catch {
    return NextResponse.json({ error: '读取联动软件失败' }, { status: 500 })
  }
}
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null)
    if (!body || typeof body !== 'object' || Array.isArray(body))
      throw new InvalidTool('无效的请求参数')
    const data = await updateGeneralSettings((settings) => changeTools(settings, body))
    return NextResponse.json({ data })
  } catch (error) {
    if (error instanceof InvalidTool)
      return NextResponse.json({ error: error.message }, { status: 400 })
    return NextResponse.json({ error: '保存联动软件失败' }, { status: 500 })
  }
}
