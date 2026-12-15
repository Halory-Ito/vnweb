import type { DiscoverFilters, DiscoverProvider, DiscoverSort, DiscoverTagOption } from '../types'

export type DiscoverProviderOption = {
  id: DiscoverProvider
  label: string
  logo: string
}

export type DiscoverSortOption = {
  value: DiscoverSort
  label: string
}

export type SelectOption = {
  value: string
  label: string
}

export const DISCOVER_PROVIDERS: DiscoverProviderOption[] = [
  { id: 'vndb', label: 'VNDB', logo: '/logos/vndb.ico' },
  { id: 'bangumi', label: 'Bangumi', logo: '/logos/bangumi.ico' },
  { id: 'steam', label: 'Steam', logo: '/logos/steam.ico' },
  { id: 'ymgal', label: 'YMGal', logo: '/logos/ymgal.ico' },
]

export const DISCOVER_SORT_OPTIONS: Record<DiscoverProvider, DiscoverSortOption[]> = {
  vndb: [
    { value: 'rank', label: '评分榜' },
    { value: 'popular', label: '人气榜' },
    { value: 'released', label: '近期发售' },
    { value: 'title', label: '标题排序' },
  ],
  bangumi: [
    { value: 'rank', label: '排名榜' },
    { value: 'score', label: '评分榜' },
    { value: 'popular', label: '热度榜' },
  ],
  steam: [
    { value: 'popular', label: '热销榜' },
    { value: 'rank', label: '好评榜' },
    { value: 'released', label: '最新发售' },
  ],
  ymgal: [{ value: 'rank', label: '最新收录' }],
}

export const STEAM_PRESET_TAGS: DiscoverTagOption[] = [
  { id: '3799', name: '视觉小说' },
  { id: '4085', name: '动漫' },
  { id: '4947', name: '恋爱' },
  { id: '1742', name: '剧情丰富' },
  { id: '6971', name: '多结局' },
  { id: '11014', name: '互动小说' },
  { id: '9551', name: '恋爱模拟' },
  { id: '5716', name: '悬疑' },
  { id: '1684', name: '奇幻' },
  { id: '3942', name: '科幻' },
  { id: '1667', name: '恐怖' },
]

export const STEAM_LANG_OPTIONS: SelectOption[] = [
  { value: 'schinese', label: '简体中文' },
  { value: 'tchinese', label: '繁体中文' },
  { value: 'japanese', label: '日语' },
  { value: 'english', label: '英语' },
]

export const STEAM_PLATFORM_OPTIONS: SelectOption[] = [
  { value: 'win', label: 'Windows' },
  { value: 'mac', label: 'macOS' },
  { value: 'linux', label: 'Linux' },
]

export const VNDB_LANG_OPTIONS: SelectOption[] = [
  { value: 'zh-Hans', label: '简体中文' },
  { value: 'zh-Hant', label: '繁体中文' },
  { value: 'ja', label: '日语' },
  { value: 'en', label: '英语' },
]

export const VNDB_PLATFORM_OPTIONS: SelectOption[] = [
  { value: 'win', label: 'PC (Windows)' },
  { value: 'mac', label: 'macOS' },
  { value: 'lin', label: 'Linux' },
  { value: 'swi', label: 'Nintendo Switch' },
  { value: 'ps5', label: 'PS5' },
  { value: 'ps4', label: 'PS4' },
  { value: 'ps3', label: 'PS3' },
  { value: 'ps2', label: 'PS2' },
  { value: 'psv', label: 'PS Vita' },
  { value: 'psp', label: 'PSP' },
  { value: 'nds', label: 'Nintendo DS' },
  { value: 'n3d', label: 'Nintendo 3DS' },
  { value: 'xbs', label: 'Xbox Series X/S' },
  { value: 'xbo', label: 'Xbox One' },
  { value: 'and', label: 'Android' },
  { value: 'ios', label: 'iOS' },
  { value: 'web', label: 'Web' },
]

export const VNDB_LENGTH_OPTIONS: SelectOption[] = [
  { value: '1', label: '极短 (< 2 小时)' },
  { value: '2', label: '较短 (2 - 10 小时)' },
  { value: '3', label: '中等 (10 - 30 小时)' },
  { value: '4', label: '较长 (30 - 50 小时)' },
  { value: '5', label: '极长 (> 50 小时)' },
]

export const VNDB_DEVSTATUS_OPTIONS: SelectOption[] = [
  { value: '0', label: '已发售' },
  { value: '1', label: '开发中' },
  { value: '2', label: '已取消' },
]

export const VNDB_PRESET_TAGS: DiscoverTagOption[] = [
  { id: 'g96', name: '纯爱' },
  { id: 'g19', name: '悬疑' },
  { id: 'g105', name: '科幻' },
  { id: 'g2', name: '奇幻' },
  { id: 'g596', name: '催泪' },
  { id: 'g35', name: '恐怖' },
  { id: 'g147', name: '喜剧' },
  { id: 'g12', name: '战斗' },
]

export const BANGUMI_META_TAGS: string[] = [
  'GALGAME',
  '视觉小说',
  'PC',
  'Switch',
  'PS4',
  'PS5',
  'RPG',
  'ADV',
  'ACT',
  'SLG',
  '中文',
]

export const BANGUMI_PRESET_TAGS: string[] = [
  'GALGAME',
  '视觉小说',
  '纯爱',
  '悬疑',
  '催泪',
  '科幻',
  '奇幻',
  '校园',
  '推理',
  '拔作',
]

export const DEFAULT_DISCOVER_PAGE_SIZE = 12

export function createEmptyDiscoverFilters(provider?: DiscoverProvider): DiscoverFilters {
  return {
    tags: provider === 'steam' ? [STEAM_PRESET_TAGS[0]!] : [],
    metaTags: [],
    lang: '',
    olang: '',
    platform: '',
    length: '',
    devstatus: '',
    dateFrom: '',
    dateTo: '',
    minRating: '',
    maxRating: '',
    minVotes: '',
    minRank: '',
    maxRank: '',
    specials: false,
    freeOnly: false,
  }
}

export function countActiveDiscoverFilters(
  provider: DiscoverProvider,
  filters: DiscoverFilters,
): number {
  if (provider === 'vndb') {
    let count = filters.tags.length
    if (filters.dateFrom || filters.dateTo) count += 1
    if (filters.minRating) count += 1
    if (filters.lang) count += 1
    if (filters.olang) count += 1
    if (filters.platform) count += 1
    if (filters.length) count += 1
    if (filters.devstatus) count += 1
    if (filters.minVotes) count += 1
    return count
  }
  if (provider === 'bangumi') {
    let count = filters.tags.length + filters.metaTags.length
    if (filters.dateFrom || filters.dateTo) count += 1
    if (filters.minRating || filters.maxRating) count += 1
    if (filters.minRank || filters.maxRank) count += 1
    return count
  }
  if (provider === 'steam') {
    let count = filters.tags.length
    if (filters.lang) count += 1
    if (filters.platform) count += 1
    if (filters.minVotes) count += 1
    if (filters.specials) count += 1
    if (filters.freeOnly) count += 1
    return count
  }
  return filters.lang ? 1 : 0
}

export function getDefaultDiscoverSort(provider: DiscoverProvider): DiscoverSort {
  return DISCOVER_SORT_OPTIONS[provider][0]?.value ?? 'rank'
}

export function getDiscoverSortOptions(
  provider: DiscoverProvider,
  hasKeyword: boolean,
): DiscoverSortOption[] {
  const base = DISCOVER_SORT_OPTIONS[provider]
  if (!hasKeyword) return base
  return [{ value: 'match', label: '相关度' }, ...base]
}
