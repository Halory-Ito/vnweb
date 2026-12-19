import type { PvManageItem, PvMetadata } from '@/types'

export type PvSearchPlatform = 'bilibili' | 'youtube' | 'steam'
export type PvVideoResult = {
  title: string
  url: string
  author: string
  publishedAt?: string
  duration: number | null
  cover: string
}

export type PvFormState = {
  coverFile?: File
  gameId: string
  name: string
  url: string
  metadata: PvMetadata
}

export type GameOption = {
  id: string
  label: string
}

export type PvPlayerMode = 'none' | 'direct' | 'embed'

export type PvItem = PvManageItem
