import {
  ADDITIONAL_GAME_METADATA_FIELDS,
  BASIC_GAME_METADATA_FIELDS,
} from '@/lib/game-metadata-fields'
import { getGamePlayStatusLabel, normalizeGamePlayStatus } from '@/lib/game-status'
import { resolveLayoutLibraryGroup } from '@/lib/settings/layout-settings'

import type { GameStatusNames } from '@/lib/game-status'
import type { LayoutLibraryGroup } from '@/lib/settings/layout-settings'
import type {
  GameCardFilterOption,
  GameCardListItem,
  GameLibrarySortField,
  GameLibrarySortOrder,
} from '@/types/game'

export const LIBRARY_GROUP_LABELS = {
  status: '游玩状态',
  ...BASIC_GAME_METADATA_FIELDS,
  ...ADDITIONAL_GAME_METADATA_FIELDS,
} satisfies Record<LayoutLibraryGroup, string>

export type LibraryGroup = keyof typeof LIBRARY_GROUP_LABELS

export const GAME_LIBRARY_SORT_LABELS = {
  name: '名称',
  public_date: '发布日期',
  last_run: '最后运行日期',
  add_date: '添加日期',
  play_time: '游玩时间',
  rating: '评分',
} as const satisfies Record<GameLibrarySortField, string>

export const GAME_LIBRARY_SORT_OPTIONS: ReadonlyArray<{
  field: GameLibrarySortField
  label: string
}> = (Object.keys(GAME_LIBRARY_SORT_LABELS) as GameLibrarySortField[]).map((field) => ({
  field,
  label: GAME_LIBRARY_SORT_LABELS[field],
}))

export const DEFAULT_GAME_LIBRARY_PAGE_SIZE = 36

export function normalizeGameLibrarySortField(
  value: string | null | undefined,
): GameLibrarySortField {
  if (value && value in GAME_LIBRARY_SORT_LABELS) {
    return value as GameLibrarySortField
  }
  return 'last_run'
}

export function normalizeGameLibrarySortOrder(
  value: string | null | undefined,
): GameLibrarySortOrder {
  return value === 'asc' ? 'asc' : 'desc'
}

function getSingleSearchParam(searchParams: Pick<URLSearchParams, 'getAll'>, key: string) {
  const values = searchParams.getAll(key)
  return values.length === 1 ? values[0] : undefined
}

export function resolveLibraryRouteParams(searchParams: Pick<URLSearchParams, 'getAll'>): {
  groupBy: LibraryGroup
  folderKey?: string
} {
  const group = getSingleSearchParam(searchParams, 'group')
  const status = getSingleSearchParam(searchParams, 'status')
  const folder = getSingleSearchParam(searchParams, 'folder')
  const field = getSingleSearchParam(searchParams, 'field')
  const groupBy = resolveLayoutLibraryGroup(group, field)
  const folderKey =
    groupBy === 'status'
      ? status !== undefined &&
        /^(?:-1|0|[1-9]\d*)$/.test(status) &&
        Number.isSafeInteger(Number(status))
        ? status
        : undefined
      : folder

  return { groupBy, folderKey }
}

export function matchesLibraryGameSearch(game: GameCardListItem, keyword: string) {
  return (
    game.title.toLowerCase().includes(keyword) ||
    (game.originalTitle?.toLowerCase().includes(keyword) ?? false) ||
    (game.tags?.some((tag) => tag.toLowerCase().includes(keyword)) ?? false) ||
    Object.values(game.searchMetadata ?? {}).some((value) => value.toLowerCase().includes(keyword))
  )
}

export function getLibraryFolderKeys(
  game: Pick<
    GameCardListItem,
    'status' | 'publishAt' | 'developer' | 'publisher' | 'searchMetadata'
  >,
  group: LibraryGroup,
  statusNames?: GameStatusNames,
): string[] {
  if (group === 'status') return [String(normalizeGamePlayStatus(game.status, statusNames))]
  if (group === 'date') return [game.searchMetadata?.date || game.publishAt || '']
  const isCompany = group === 'developer' || group === 'publisher'
  const value = isCompany ? game[group] : game.searchMetadata?.[group]
  const separator = isCompany ? /[,，、;；]+/ : /[,，、/;；&]+/

  const names = new Set(
    (value ?? '')
      .split(separator)
      .map((name) => name.trim())
      .filter(Boolean),
  )
  return names.size ? [...names] : ['']
}

export function getLibraryFolderTitle(
  group: LibraryGroup,
  key: string,
  statusNames?: GameStatusNames,
) {
  if (group === 'status') return getGamePlayStatusLabel(Number(key), statusNames)
  if (group === 'developer' || group === 'publisher')
    return key || `未知${LIBRARY_GROUP_LABELS[group]}`
  return key || '未分类'
}

export function getLibraryFolderHref(group: LibraryGroup, key?: string) {
  const params = new URLSearchParams()
  if (group !== 'status') params.set('group', group)
  if (key !== undefined) params.set(group === 'status' ? 'status' : 'folder', key)
  const query = params.toString()
  return query ? `/game/home?${query}` : '/game/home'
}

export function buildLibraryFilterOptions(
  games: readonly GameCardListItem[],
  statusNames?: GameStatusNames,
): {
  status: GameCardFilterOption[]
  developer: GameCardFilterOption[]
} {
  const statusKeys = new Set<string>()
  const developerKeys = new Set<string>()
  for (const game of games) {
    for (const key of getLibraryFolderKeys(game, 'status', statusNames)) statusKeys.add(key)
    for (const key of getLibraryFolderKeys(game, 'developer')) developerKeys.add(key)
  }

  return {
    status: [...statusKeys]
      .sort((a, b) => Number(a) - Number(b))
      .map((key) => ({
        value: key,
        label: getLibraryFolderTitle('status', key, statusNames),
      })),
    developer: [...developerKeys]
      .sort((a, b) => a.localeCompare(b))
      .map((key) => ({
        value: `developer:${key}`,
        label: getLibraryFolderTitle('developer', key),
      })),
  }
}

function sortableDate(value: string) {
  const timestamp = Date.parse(value)
  return Number.isNaN(timestamp) ? Number.MIN_SAFE_INTEGER : timestamp
}

export function sortLibraryGames<Game extends GameCardListItem>(
  games: readonly Game[],
  field: GameLibrarySortField,
  order: GameLibrarySortOrder,
): Game[] {
  const dir = order === 'asc' ? 1 : -1
  if (field === 'name') {
    return [...games].sort((a, b) => a.title.localeCompare(b.title) * dir)
  }
  if (field === 'play_time' || field === 'rating') {
    const key = field === 'play_time' ? 'playTime' : 'rating'
    return [...games].sort((a, b) => (a[key] - b[key]) * dir)
  }
  const key = field === 'public_date' ? 'publishAt' : field === 'last_run' ? 'lastRunAt' : 'addedAt'
  const timestamps = new Map<Game, number>()
  for (const game of games) {
    timestamps.set(game, sortableDate(game[key]))
  }
  return [...games].sort((a, b) => ((timestamps.get(a) ?? 0) - (timestamps.get(b) ?? 0)) * dir)
}
