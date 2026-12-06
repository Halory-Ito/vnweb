import { NextRequest, NextResponse } from 'next/server'

import { saveOstAudioFile } from '@/lib/server/ost-storage'

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file')

    if (!(file instanceof File)) {
      return NextResponse.json({ error: '未检测到上传的音频文件' }, { status: 400 })
    }

    const saved = await saveOstAudioFile(file)
    return NextResponse.json({ data: saved })
  } catch (error) {
    console.error('Upload OST audio failed:', error)
    return NextResponse.json({ error: (error as Error).message || '上传音频失败' }, { status: 400 })
  }
}
