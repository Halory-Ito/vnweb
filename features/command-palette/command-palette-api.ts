import { api } from '@/lib/request-utils'

export type CommandPaletteGameItem = {
  id: number
  title: string
  developer: string
  hasExe: boolean
  href: string
}

export type CommandPaletteRecentVisitItem = {
  id: number
  gameId: number
  type: string
  title: string
  href: string
}

export type CommandPaletteCharacterItem = {
  id: number
  gameId: number
  name: string
  gameTitle: string
  href: string
}

export type CommandPaletteMemoryItem = {
  id: number
  gameId: number
  title: string
  gameTitle: string
  href: string
}

export type CommandPaletteGuideItem = {
  id: number
  gameId: number
  name: string
  gameTitle: string
  href: string
}

export type CommandPaletteOstItem = {
  id: number
  gameId: number
  name: string
  gameTitle: string
  href: string
}

export type CommandPaletteQuoteItem = {
  id: number
  gameId: number
  content: string
  gameTitle: string
  href: string
}

export type CommandPaletteSearchResult = {
  query: string
  recentGames: CommandPaletteGameItem[]
  recentVisits: CommandPaletteRecentVisitItem[]
  games: CommandPaletteGameItem[]
  characters: CommandPaletteCharacterItem[]
  memories: CommandPaletteMemoryItem[]
  guides: CommandPaletteGuideItem[]
  osts: CommandPaletteOstItem[]
  quotes: CommandPaletteQuoteItem[]
}

export type RandomGameResult = {
  id: number
  title: string
  developer: string
  href: string
} | null

export async function searchCommandPaletteApi(
  params: {
    q: string
    includeNsfw: boolean
  },
  signal?: AbortSignal,
): Promise<CommandPaletteSearchResult> {
  const response = await api.request<{ data: CommandPaletteSearchResult }>({
    method: 'GET',
    url: '/command-palette/search',
    params: {
      q: params.q,
      includeNsfw: params.includeNsfw,
    },
    signal,
  })
  return response.data.data
}

export async function pickRandomGameApi(params: {
  includeNsfw: boolean
}): Promise<RandomGameResult> {
  const response = await api.request<{ data: { game: RandomGameResult } }>({
    method: 'GET',
    url: '/command-palette/search',
    params: {
      mode: 'random',
      includeNsfw: params.includeNsfw,
    },
  })
  return response.data.data.game
}
