import { api } from '@/lib/request-utils'

import type { GameImageType } from '@/lib/game-image-sources'

export const platformVisibilityKeys = [
  'steam',
  'bangumi',
  'vndb',
  'ymgal',
  'steamgriddb',
  'igdb',
  'rawg',
  'thegamesdb',
  'giantbomb',
  'yandere',
  'konachan',
  'safebooru',
  'danbooru',
  'gelbooru',
  'wallhaven',
  'meting',
  'enhanced',
  'bilibili',
  'youtube',
] as const
export type PlatformVisibilityKey = (typeof platformVisibilityKeys)[number]

export const platformFeatureCategories = [
  {
    id: 'library-import',
    label: '游戏库导入',
    platforms: ['steam', 'bangumi', 'vndb', 'ymgal'],
  },
  {
    id: 'game-metadata',
    label: '游戏资料',
    platforms: ['bangumi', 'vndb', 'ymgal', 'steam', 'steamgriddb'],
  },
  {
    id: 'character-metadata',
    label: '角色资料',
    platforms: ['vndb', 'bangumi', 'ymgal'],
  },
  {
    id: 'status-sync',
    label: '状态同步',
    platforms: ['bangumi', 'vndb'],
  },
  {
    id: 'rating-sync',
    label: '评分同步',
    platforms: ['bangumi', 'vndb'],
  },
  {
    id: 'game-cover',
    label: '游戏封面',
    platforms: [
      'steamgriddb',
      'vndb',
      'steam',
      'bangumi',
      'igdb',
      'thegamesdb',
      'giantbomb',
      'yandere',
      'konachan',
      'safebooru',
      'danbooru',
      'gelbooru',
    ],
  },
  {
    id: 'game-bg',
    label: '游戏背景',
    platforms: [
      'steamgriddb',
      'vndb',
      'steam',
      'igdb',
      'rawg',
      'thegamesdb',
      'giantbomb',
      'yandere',
      'konachan',
      'safebooru',
      'danbooru',
      'gelbooru',
      'wallhaven',
    ],
  },
  {
    id: 'game-icon',
    label: '游戏图标',
    platforms: ['steamgriddb'],
  },
  {
    id: 'game-logo',
    label: '游戏徽标',
    platforms: ['steamgriddb', 'steam', 'thegamesdb'],
  },
  {
    id: 'music-service',
    label: '音乐服务',
    platforms: ['meting', 'enhanced'],
  },
  { id: 'video-service', label: '视频解析', platforms: ['bilibili', 'youtube', 'steam'] },
] as const satisfies readonly {
  id: string
  label: string
  platforms: readonly PlatformVisibilityKey[]
}[]

export type MetadataProvider = Extract<
  (typeof platformFeatureCategories)[number],
  { id: 'game-metadata' }
>['platforms'][number]

export function isMetadataProvider(value: string): value is MetadataProvider {
  return isValidPlatformFeaturePair('game-metadata', value)
}

export type PlatformFeatureCategory = (typeof platformFeatureCategories)[number]['id']
export type PlatformFeatureToggleKey = `${PlatformFeatureCategory}:${PlatformVisibilityKey}`
export type PlatformVisibility = Partial<
  Record<PlatformVisibilityKey | PlatformFeatureToggleKey, boolean>
>

export const GAME_IMAGE_TYPE_TO_FEATURE_CATEGORY: Record<GameImageType, PlatformFeatureCategory> = {
  cover: 'game-cover',
  bg: 'game-bg',
  icon: 'game-icon',
  logo: 'game-logo',
}

const PLATFORM_VISIBILITY_KEY_SET = new Set<string>(platformVisibilityKeys)

const IMAGE_FEATURE_CATEGORIES = new Set<PlatformFeatureCategory>([
  'game-cover',
  'game-bg',
  'game-icon',
  'game-logo',
])

const DEFAULT_ENABLED_METADATA_PLATFORMS = new Set<PlatformVisibilityKey>([
  'bangumi',
  'vndb',
  'steam',
])

const DEFAULT_ENABLED_CHARACTER_PLATFORMS = new Set<PlatformVisibilityKey>(['vndb', 'bangumi'])

const DEFAULT_ENABLED_IMAGE_PLATFORMS = new Set<PlatformVisibilityKey>([
  'steamgriddb',
  'vndb',
  'steam',
  'bangumi',
  'yandere',
  'konachan',
  'safebooru',
  'wallhaven',
])

const FEATURE_PLATFORMS_MAP: ReadonlyMap<
  PlatformFeatureCategory,
  ReadonlySet<PlatformVisibilityKey>
> = new Map(
  platformFeatureCategories.map((category) => [
    category.id,
    new Set<PlatformVisibilityKey>(category.platforms),
  ]),
)

const PLATFORM_CATEGORIES_MAP: ReadonlyMap<
  PlatformVisibilityKey,
  readonly PlatformFeatureCategory[]
> = new Map(
  platformVisibilityKeys.map((platform) => [
    platform,
    platformFeatureCategories
      .filter((category) =>
        (category.platforms as readonly PlatformVisibilityKey[]).includes(platform),
      )
      .map((category) => category.id),
  ]),
)

export function isPlatformVisibilityKey(value: string): value is PlatformVisibilityKey {
  return PLATFORM_VISIBILITY_KEY_SET.has(value)
}

export function getPlatformFeatureKey(
  category: PlatformFeatureCategory,
  platform: PlatformVisibilityKey,
): PlatformFeatureToggleKey {
  return `${category}:${platform}`
}

export function isValidPlatformFeaturePair(
  category: string,
  platform: string,
): category is PlatformFeatureCategory {
  if (!isPlatformVisibilityKey(platform)) return false
  const set = FEATURE_PLATFORMS_MAP.get(category as PlatformFeatureCategory)
  return set ? set.has(platform) : false
}

export function getCategoriesForPlatform(
  platform: PlatformVisibilityKey,
): readonly PlatformFeatureCategory[] {
  return PLATFORM_CATEGORIES_MAP.get(platform) ?? []
}

export const allPlatformFeatureToggleKeys: readonly PlatformFeatureToggleKey[] =
  platformFeatureCategories.flatMap((category) =>
    category.platforms.map((platform) => getPlatformFeatureKey(category.id, platform)),
  )

type AccountProvider = 'steam' | 'bangumi' | 'vndb' | 'ymgal'
type HasBoundAccount = (provider: AccountProvider) => boolean

/** 布尔值表示开关已确定，平台名表示还需检查该账号是否已绑定。 */
export function resolvePlatformFeatureRule(
  category: PlatformFeatureCategory,
  platform: PlatformVisibilityKey,
  visibility: PlatformVisibility | undefined,
): boolean | AccountProvider {
  const featureValue = visibility?.[getPlatformFeatureKey(category, platform)]
  if (typeof featureValue === 'boolean') return featureValue

  const legacyValue = visibility?.[platform]
  if (typeof legacyValue === 'boolean') return legacyValue

  // Steam 库导入需要 API Key。Bangumi / VNDB / YMGal 的导入与同步跟随账号绑定状态。
  if (category === 'library-import' || category === 'status-sync' || category === 'rating-sync') {
    if (platform === 'bangumi' || platform === 'vndb' || platform === 'ymgal') return platform
    return false
  }
  if (category === 'game-metadata') return DEFAULT_ENABLED_METADATA_PLATFORMS.has(platform)
  if (category === 'character-metadata') return DEFAULT_ENABLED_CHARACTER_PLATFORMS.has(platform)
  if (IMAGE_FEATURE_CATEGORIES.has(category)) return DEFAULT_ENABLED_IMAGE_PLATFORMS.has(platform)
  if (category === 'music-service' || category === 'video-service') return true
  return false
}

export function isPlatformFeatureEnabled(
  category: PlatformFeatureCategory,
  platform: PlatformVisibilityKey,
  visibility: PlatformVisibility | undefined,
  hasBoundAccount: HasBoundAccount,
): boolean {
  const rule = resolvePlatformFeatureRule(category, platform, visibility)
  return typeof rule === 'boolean' ? rule : hasBoundAccount(rule)
}

export function isPlatformConfigVisible(
  platform: PlatformVisibilityKey,
  visibility: PlatformVisibility | undefined,
  hasBoundAccount: HasBoundAccount,
): boolean {
  return getCategoriesForPlatform(platform).some((category) =>
    isPlatformFeatureEnabled(category, platform, visibility, hasBoundAccount),
  )
}

export const getPlatformVisibilityApi = async () =>
  (
    await api.request<PlatformVisibility>({
      method: 'GET',
      url: '/settings/platform/visibility',
    })
  ).data

export const savePlatformVisibilityApi = async (data: {
  category: PlatformFeatureCategory
  platform: PlatformVisibilityKey
  visible: boolean
}) => {
  const response = await api.request<PlatformVisibility>({
    method: 'PATCH',
    url: '/settings/platform/visibility',
    data,
  })
  return response.data
}

// 批量资料接口仅从 SteamGridDB 获取额外图片，其他数据源只提供封面。
export function metadataImageCategory(provider: string, field: string) {
  if (field === 'cover')
    return provider === 'ymgal' ? null : GAME_IMAGE_TYPE_TO_FEATURE_CATEGORY.cover
  if (field === 'bg' || field === 'icon' || field === 'logo')
    return provider === 'steamgriddb' ? GAME_IMAGE_TYPE_TO_FEATURE_CATEGORY[field] : null
  return undefined
}
