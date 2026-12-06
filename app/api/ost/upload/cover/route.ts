import { NextRequest, NextResponse } from 'next/server'

import { saveOstCoverFile } from '@/lib/server/ost-storage'

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file')

    if (!(file instanceof File)) {
      return NextResponse.json({ error: '未检测到上传的封面图片' }, { status: 400 })
    }

    const saved = await saveOstCoverFile(file)
    return NextResponse.json({ data: saved })
  } catch (error) {
    console.error('Upload OST cover failed:', error)
    return NextResponse.json({ error: (error as Error).message || '上传封面失败' }, { status: 400 })
  }
}
