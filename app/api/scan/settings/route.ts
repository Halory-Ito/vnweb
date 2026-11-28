import { NextRequest, NextResponse } from 'next/server'

import { readScanSettings, writeScanSettings } from '@/lib/server/scan-settings'

const getScanSettings = async () => {
  try {
    const data = await readScanSettings()
    return NextResponse.json({ data })
  } catch (error) {
    console.error('Get scan settings failed:', error)
    return NextResponse.json({ error: '获取全局扫描设置失败' }, { status: 500 })
  }
}

const updateScanSettings = async (req: NextRequest) => {
  try {
    const body = (await req.json().catch(() => null)) as { excludePaths?: unknown } | null
    if (!body || !Array.isArray(body.excludePaths)) {
      return NextResponse.json({ error: '排除路径格式不正确' }, { status: 400 })
    }

    const saved = await writeScanSettings({ excludePaths: body.excludePaths })
    return NextResponse.json({ data: saved })
  } catch (error) {
    console.error('Update scan settings failed:', error)
    return NextResponse.json({ error: '保存全局扫描设置失败' }, { status: 500 })
  }
}

export { getScanSettings as GET, updateScanSettings as PUT }
