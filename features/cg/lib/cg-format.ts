import { selectDirectory } from '@/api'
import { isDesktopRuntime, pickDesktopGamePath } from '@/lib/desktop-window'

import type { CgDetailSort, CgRecord } from '@/types/cg'

export const CG_CATEGORY_OPTIONS = [
  { value: 'cg', label: '事件 CG' },
  { value: 'scene', label: '场景' },
  { value: 'character', label: '立绘' },
  { value: 'event', label: '特典宣传' },
  { value: 'other', label: '其他' },
] as const

export const CG_FILTER_CATEGORY_OPTIONS = [
  { value: 'all', label: '全部分类' },
  ...CG_CATEGORY_OPTIONS,
  { value: 'uncategorized', label: '未分类' },
] as const

export const CG_DETAIL_SORT_OPTIONS: ReadonlyArray<{ value: CgDetailSort; label: string }> = [
  { value: 'sort_asc', label: '默认排序' },
  { value: 'recent_desc', label: '最新添加' },
  { value: 'name_asc', label: '按名称' },
  { value: 'resolution_desc', label: '按分辨率' },
]

const CATEGORY_LABEL_MAP: Record<string, string> = {
  cg: '事件 CG',
  scene: '场景',
  character: '立绘',
  event: '特典宣传',
  other: '其他',
}

export function getCgCategoryLabel(category: string): string {
  const normalized = category.trim().toLowerCase()
  if (!normalized) {
    return '未分类'
  }
  return CATEGORY_LABEL_MAP[normalized] ?? category.trim()
}

export function getCgDisplayName(cg: Pick<CgRecord, 'id' | 'name' | 'category'>): string {
  const trimmed = cg.name.trim()
  if (trimmed) {
    return trimmed
  }
  const categoryLabel = cg.category.trim() ? getCgCategoryLabel(cg.category) : 'CG'
  return `${categoryLabel} #${cg.id}`
}

export function getCgGameTitle(gameName: string, gameNameCn: string): string {
  return gameNameCn.trim() || gameName.trim() || '未命名游戏'
}

export function formatCgResolution(width: number | null, height: number | null): string {
  if (!width || !height || width <= 0 || height <= 0) {
    return ''
  }
  return `${width}×${height}`
}

export function formatSearchImageCaption(item: {
  width: number
  height: number
  label?: string
}): string {
  const sizeText = formatCgResolution(item.width, item.height)
  return [sizeText, item.label].filter(Boolean).join(' · ') || '原图'
}

export function formatCgFileSize(bytes: number | null): string {
  if (!bytes || bytes <= 0) {
    return ''
  }
  if (bytes < 1024) {
    return `${bytes} B`
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function getCgErrorMessage(error: unknown, fallback: string): string {
  const err = error as {
    response?: { data?: { error?: string } }
    message?: string
  }
  return err?.response?.data?.error || err?.message || fallback
}

export async function pickCgDirectory(title = '选择 CG 图片目录'): Promise<string | null> {
  if (isDesktopRuntime()) {
    return pickDesktopGamePath('saveDirectory')
  }
  const directory = await selectDirectory(title)
  return directory || null
}

export type CgEditFormState = {
  name: string
  url: string
  thumbnail: string
  category: string
  source: string
  sortOrder: string
  description: string
}

export function cgToEditFormState(cg: CgRecord): CgEditFormState {
  return {
    name: cg.name,
    url: cg.url,
    thumbnail: cg.thumbnail,
    category: cg.category || 'cg',
    source: cg.source,
    sortOrder: String(cg.sortOrder ?? 0),
    description: cg.description,
  }
}
