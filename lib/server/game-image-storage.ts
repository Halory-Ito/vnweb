import { isAxiosError } from 'axios'
import { imageSize } from 'image-size'
import { createHash, randomUUID } from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'

import { api } from '@/lib/request-utils'
import { getAssetsDir } from '@/lib/server/runtime-paths.mjs'

type ImageAssetType = 'cover' | 'bg' | 'icon' | 'logo'

type LocalizeGameImageInput = {
  gameName: string
  releaseDate?: string
  imageType: ImageAssetType
  sourceUrl: string
}

type ImageFileInfoInput = {
  gameName: string
  releaseDate?: string
  imageType: ImageAssetType
  sourceUrl: string
  contentType?: string | null
  fingerprint?: string
}

const SELECTED_IMAGE_DOWNLOAD_TIMEOUT = 15_000

const CONTENT_TYPE_EXT_MAP: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/bmp': 'bmp',
  'image/x-icon': 'ico',
  'image/vnd.microsoft.icon': 'ico',
  'image/svg+xml': 'svg',
}

const sanitizeFileNamePart = (value: string) =>
  value
    .trim()
    .replace(/[<>:"/\\|?*]/g, '_')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')

const normalizeReleaseDate = (value: string | undefined) => {
  const raw = (value || '').trim()
  if (!raw) {
    return 'unknown-date'
  }

  const matched = raw.match(/\d{4}-\d{2}-\d{2}/)
  if (matched) {
    return matched[0]
  }

  const date = new Date(raw)
  if (Number.isNaN(date.getTime())) {
    return sanitizeFileNamePart(raw) || 'unknown-date'
  }

  const year = String(date.getFullYear())
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const pickExtFromUrl = (url: string) => {
  try {
    const parsed = new URL(url)
    const ext = path.extname(parsed.pathname).replace('.', '').toLowerCase()
    if (!ext) {
      return ''
    }

    if (!/^[a-z0-9]+$/.test(ext)) {
      return ''
    }

    return ext
  } catch {
    return ''
  }
}

const pickExtFromContentType = (contentType: string | null) => {
  if (!contentType) {
    return ''
  }

  const normalized = contentType.split(';')[0].trim().toLowerCase()
  return CONTENT_TYPE_EXT_MAP[normalized] || ''
}

const pickExtFromDataUrl = (value: string) => {
  const matched = value.match(/^data:([^;,]+)[;,]/i)
  if (!matched) {
    return ''
  }
  return pickExtFromContentType(matched[1] || '')
}

const isRemoteImageUrl = (value: string) => /^https?:\/\//i.test(value)

const isLocalAssetPath = (value: string) => value.startsWith('/assets/')

const isDataUrl = (value: string) => /^data:/i.test(value)

const toImageFileInfo = ({
  gameName,
  releaseDate,
  imageType,
  sourceUrl,
  contentType,
  fingerprint,
}: ImageFileInfoInput) => {
  const safeName = sanitizeFileNamePart(gameName) || 'game'
  const safeDate = normalizeReleaseDate(releaseDate)
  const extFromHeader = pickExtFromContentType(contentType || null)
  const extFromDataUrl = pickExtFromDataUrl(sourceUrl)
  const extFromUrl = pickExtFromUrl(sourceUrl)
  const fileExt = extFromHeader || extFromDataUrl || extFromUrl || 'jpg'
  const suffix = fingerprint ? `_${fingerprint}` : ''
  const fileName = `${safeName}_${safeDate}_${imageType}${suffix}.${fileExt}`

  const assetsDir = path.join(getAssetsDir(), imageType)

  return {
    assetsDir,
    assetPath: path.join(assetsDir, fileName),
    publicPath: `/assets/${imageType}/${fileName}`,
  }
}

const decodeDataUrl = (value: string) => {
  const matched = value.match(/^data:([^;,]+)?(;base64)?,(.*)$/i)
  if (!matched) {
    throw new Error('无效的 data url 图片')
  }

  const mime = matched[1] || ''
  const encoded = matched[3] || ''
  const isBase64 = Boolean(matched[2])
  const raw = isBase64
    ? Buffer.from(encoded, 'base64')
    : Buffer.from(decodeURIComponent(encoded), 'utf8')

  return {
    mime,
    buffer: raw,
  }
}

async function storeGameImage(
  input: LocalizeGameImageInput,
  buffer: Buffer,
  contentType: string | undefined,
  fingerprinted: boolean,
) {
  const fingerprint = fingerprinted
    ? createHash('sha256').update(buffer).digest('hex').slice(0, 16)
    : undefined
  const target = toImageFileInfo({ ...input, contentType, fingerprint })
  const temporary = path.join(target.assetsDir, `.${randomUUID()}.tmp`)
  try {
    await fs.mkdir(target.assetsDir, { recursive: true })
    await fs.writeFile(temporary, buffer)
    await fs.rename(temporary, target.assetPath)
  } catch (error) {
    await fs.rm(temporary, { force: true }).catch(() => undefined)
    const code = (error as NodeJS.ErrnoException)?.code
    throw new Error(code ? `图片写入本地失败（${code}）` : '图片写入本地失败', { cause: error })
  }
  return target.publicPath
}

async function downloadGameImage(sourceUrl: string, timeout?: number) {
  const response = await api
    .request<ArrayBuffer>({
      method: 'GET',
      url: sourceUrl,
      adapter: 'fetch',
      responseType: 'arraybuffer',
      timeout,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      },
    })
    .catch((error: unknown) => {
      if (!isAxiosError(error)) throw error
      const status = error.response?.status
      const message = status
        ? `图片服务器返回 HTTP ${status}`
        : error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT'
          ? '图片下载超时'
          : '无法连接到图片服务器'
      throw new Error(message, { cause: error })
    })
  const buffer = Buffer.from(response.data)
  const header = response.headers['content-type']
  const contentType = typeof header === 'string' ? header.split(';')[0].trim().toLowerCase() : ''
  if (buffer.length === 0) throw new Error('图片服务器返回了空文件')
  if (!contentType.startsWith('image/')) {
    try {
      imageSize(buffer)
    } catch (error) {
      throw new Error('图片服务器返回的内容不是图片', { cause: error })
    }
  }
  return { buffer, contentType }
}

const localizeGameImageInternal = async (
  input: LocalizeGameImageInput,
  fingerprinted = false,
): Promise<string> => {
  const sourceUrl = input.sourceUrl.trim()
  if (isDataUrl(sourceUrl)) {
    const { buffer, mime } = decodeDataUrl(sourceUrl)
    return storeGameImage({ ...input, sourceUrl }, buffer, mime, fingerprinted)
  }
  if (!isRemoteImageUrl(sourceUrl)) return sourceUrl

  const { buffer, contentType } = await downloadGameImage(sourceUrl)
  return storeGameImage({ ...input, sourceUrl }, buffer, contentType, fingerprinted)
}

export async function localizeSelectedGameImage(
  input: LocalizeGameImageInput,
  fallbackUrl?: string,
) {
  const sourceUrl = input.sourceUrl.trim()
  if (!isRemoteImageUrl(sourceUrl)) {
    return { path: await localizeGameImageInternal(input, true), usedFallback: false }
  }

  const download = async (url: string) => ({
    url,
    ...(await downloadGameImage(url, SELECTED_IMAGE_DOWNLOAD_TIMEOUT)),
  })
  const fallback = fallbackUrl?.trim()
  const image = await download(sourceUrl).catch(async (originalError: Error) => {
    if (!fallback || fallback === sourceUrl || !isRemoteImageUrl(fallback)) throw originalError
    return download(fallback).catch((fallbackError: Error) => {
      throw new Error(
        `原图下载失败：${originalError.message}。预览图下载失败：${fallbackError.message}`,
        { cause: fallbackError },
      )
    })
  })
  const localPath = await storeGameImage(
    { ...input, sourceUrl: image.url },
    image.buffer,
    image.contentType,
    true,
  )
  return { path: localPath, usedFallback: image.url !== sourceUrl }
}

export const predictLocalGameImagePath = ({
  gameName,
  releaseDate,
  imageType,
  sourceUrl,
}: LocalizeGameImageInput): string => {
  const normalizedUrl = sourceUrl.trim()
  if (!normalizedUrl || isLocalAssetPath(normalizedUrl)) {
    return normalizedUrl
  }

  if (!isRemoteImageUrl(normalizedUrl) && !isDataUrl(normalizedUrl)) {
    return normalizedUrl
  }

  return toImageFileInfo({
    gameName,
    releaseDate,
    imageType,
    sourceUrl: normalizedUrl,
  }).publicPath
}

export const localizeGameImage = async ({
  gameName,
  releaseDate,
  imageType,
  sourceUrl,
}: LocalizeGameImageInput): Promise<string> => {
  return localizeGameImageInternal({
    gameName,
    releaseDate,
    imageType,
    sourceUrl,
  })
}

export const localizeGameImageInBackground = ({
  gameName,
  releaseDate,
  imageType,
  sourceUrl,
}: LocalizeGameImageInput): string => {
  const targetPath = predictLocalGameImagePath({
    gameName,
    releaseDate,
    imageType,
    sourceUrl,
  })

  void localizeGameImageInternal({
    gameName,
    releaseDate,
    imageType,
    sourceUrl,
  }).catch((error) => {
    console.error('Background image localization failed:', error)
  })

  return targetPath
}

export const localizeGameImageFields = async (params: {
  gameName: string
  releaseDate?: string
  cover?: string
  bg?: string
  icon?: string
  logo?: string
}) => {
  const { gameName, releaseDate } = params

  const [cover, bg, icon, logo] = await Promise.all([
    params.cover
      ? localizeGameImage({
          gameName,
          releaseDate,
          imageType: 'cover',
          sourceUrl: params.cover,
        })
      : Promise.resolve(''),
    params.bg
      ? localizeGameImage({
          gameName,
          releaseDate,
          imageType: 'bg',
          sourceUrl: params.bg,
        })
      : Promise.resolve(''),
    params.icon
      ? localizeGameImage({
          gameName,
          releaseDate,
          imageType: 'icon',
          sourceUrl: params.icon,
        })
      : Promise.resolve(''),
    params.logo
      ? localizeGameImage({
          gameName,
          releaseDate,
          imageType: 'logo',
          sourceUrl: params.logo,
        })
      : Promise.resolve(''),
  ])

  return {
    cover,
    bg,
    icon,
    logo,
  }
}

export const localizeGameImageFieldsInBackground = (params: {
  gameName: string
  releaseDate?: string
  cover?: string
  bg?: string
  icon?: string
  logo?: string
}) => {
  const { gameName, releaseDate } = params

  const cover = params.cover
    ? localizeGameImageInBackground({
        gameName,
        releaseDate,
        imageType: 'cover',
        sourceUrl: params.cover,
      })
    : ''
  const bg = params.bg
    ? localizeGameImageInBackground({
        gameName,
        releaseDate,
        imageType: 'bg',
        sourceUrl: params.bg,
      })
    : ''
  const icon = params.icon
    ? localizeGameImageInBackground({
        gameName,
        releaseDate,
        imageType: 'icon',
        sourceUrl: params.icon,
      })
    : ''
  const logo = params.logo
    ? localizeGameImageInBackground({
        gameName,
        releaseDate,
        imageType: 'logo',
        sourceUrl: params.logo,
      })
    : ''

  return {
    cover,
    bg,
    icon,
    logo,
  }
}
