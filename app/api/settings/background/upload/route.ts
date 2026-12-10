import { NextRequest, NextResponse } from 'next/server'
import { randomUUID } from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'

import { getAssetsDir } from '@/lib/server/runtime-paths.mjs'
import {
  getBackgroundImageExtension,
  isValidBackgroundName,
} from '@/lib/settings/background-upload-name'

import type { BackgroundUploadTarget } from '@/lib/settings/background-settings'

const MAX_UPLOAD_SIZE = 20 * 1024 * 1024

const VALID_UPLOAD_TARGETS = new Set<BackgroundUploadTarget>([
  'pc',
  'mobile',
  'season-spring',
  'season-summer',
  'season-autumn',
  'season-winter',
])

const getCustomBgDir = () => path.join(getAssetsDir(), 'bg', 'custom')

const removeOldCustomBackgrounds = async (target: BackgroundUploadTarget, filename: string) => {
  try {
    const customBgDir = getCustomBgDir()
    const entries = await fs.readdir(customBgDir)
    for (const entry of entries) {
      // 只删除对应目标槽位的旧背景（以槽位前缀开头的文件）
      if (entry.startsWith(`${target}-`) && entry.toLowerCase() !== filename.toLowerCase()) {
        const filePath = path.join(customBgDir, entry)
        const stat = await fs.stat(filePath)
        if (stat.isFile()) {
          await fs.unlink(filePath)
        }
      }
    }
  } catch {
    // Directory may not exist yet; that's fine.
  }
}

let uploadQueue = Promise.resolve()

const uploadBackgroundImage = async (req: NextRequest) => {
  try {
    const formData = await req.formData()
    const file = formData.get('file')
    const rawTarget = formData.get('target') ?? formData.get('device')
    const requestedName = formData.get('name')

    if (!(file instanceof File)) {
      return NextResponse.json({ error: '未检测到上传文件' }, { status: 400 })
    }

    if (!file.type.startsWith('image/')) {
      return NextResponse.json({ error: '仅支持图片文件' }, { status: 400 })
    }

    if (file.size <= 0 || file.size > MAX_UPLOAD_SIZE) {
      return NextResponse.json({ error: '图片大小需在 1B 到 20MB 之间' }, { status: 400 })
    }

    const uploadTarget: BackgroundUploadTarget =
      typeof rawTarget === 'string' && VALID_UPLOAD_TARGETS.has(rawTarget as BackgroundUploadTarget)
        ? (rawTarget as BackgroundUploadTarget)
        : 'pc'

    const name = typeof requestedName === 'string' ? requestedName.trim() : ''
    if (
      (requestedName !== null && typeof requestedName !== 'string') ||
      !isValidBackgroundName(name)
    ) {
      return NextResponse.json(
        { error: '图片名称只能包含文字、数字、空格、连字符和下划线，最多 60 字' },
        { status: 400 },
      )
    }
    const customBgDir = getCustomBgDir()
    const ext = getBackgroundImageExtension(file.name, file.type)
    const fileName = `${uploadTarget}-${name || Date.now()}${ext}`
    const targetPath = path.join(customBgDir, fileName)

    const version = randomUUID()
    const bytes = Buffer.from(await file.arrayBuffer())
    const save = uploadQueue.then(async () => {
      const temporaryPath = path.join(customBgDir, `.${version}.tmp`)
      await fs.mkdir(customBgDir, { recursive: true })
      try {
        await fs.writeFile(temporaryPath, bytes, { flag: 'wx' })
        await fs.rename(temporaryPath, targetPath)
      } finally {
        await fs.rm(temporaryPath, { force: true }).catch(() => {})
      }
      await removeOldCustomBackgrounds(uploadTarget, fileName)
    })
    uploadQueue = save.catch(() => {})
    await save

    return NextResponse.json({
      data: {
        path: `/assets/bg/custom/${fileName}?v=${version}`,
        device: uploadTarget,
        target: uploadTarget,
      },
    })
  } catch (error) {
    console.error('Upload background image failed:', error)
    return NextResponse.json(
      { error: (error as Error).message || '上传背景图片失败' },
      { status: 500 },
    )
  }
}

export { uploadBackgroundImage as POST }
