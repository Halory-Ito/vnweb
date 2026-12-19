import { imageSize } from 'image-size'

import { saveMediaCoverFile } from '@/lib/server/ost-storage'

export async function POST(request: Request) {
  try {
    const file = (await request.formData()).get('file')
    if (!(file instanceof File) || !file.size || file.size > 20 * 1024 * 1024)
      return Response.json({ error: '请选择 20 MB 以内的图片' }, { status: 400 })
    const { type } = imageSize(new Uint8Array(await file.arrayBuffer()))
    if (!type || !['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'avif'].includes(type))
      return Response.json({ error: '不支持该封面格式' }, { status: 400 })
    return Response.json(await saveMediaCoverFile(file, 'pv'))
  } catch {
    return Response.json({ error: '封面上传失败，请检查图片' }, { status: 400 })
  }
}
