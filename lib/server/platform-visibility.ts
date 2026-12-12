import { getBoundThirdPartyAccount } from '@/app/api/game/third-party-import/_shared'
import { readConfig } from '@/lib/server/config-rw'
import {
  getCategoriesForPlatform,
  resolvePlatformFeatureRule,
  type MetadataProvider,
  type PlatformFeatureCategory,
  type PlatformVisibility,
  type PlatformVisibilityKey,
} from '@/lib/settings/platform-visibility'

/** 在服务端校验指定平台（或具体功能分类下）是否已在「设置 → 平台」中开启。 */
export async function isPlatformEnabledOnServer(
  key: PlatformVisibilityKey,
  category?: PlatformFeatureCategory,
): Promise<boolean> {
  const { settings } = await readConfig()
  const visibility = (settings as { platformVisibility?: PlatformVisibility })?.platformVisibility

  const categories = category ? [category] : getCategoriesForPlatform(key)
  const rules = categories.map((item) => resolvePlatformFeatureRule(item, key, visibility))
  if (rules.includes(true)) return true

  const account = rules.find((rule) => typeof rule === 'string')
  return account ? Boolean(await getBoundThirdPartyAccount(account)) : false
}

/** 条目关联只用搜索，第三方收藏导入只用详情。 */
export async function checkGameLookup(request: Request, key: MetadataProvider) {
  const purpose = new URL(request.url).searchParams.get('purpose')
  let allowed: boolean
  if (
    purpose === 'sync-entry' &&
    request.method === 'POST' &&
    (key === 'bangumi' || key === 'vndb')
  ) {
    allowed =
      (await isPlatformEnabledOnServer(key, 'status-sync')) ||
      (await isPlatformEnabledOnServer(key, 'rating-sync'))
  } else if (
    purpose === 'library-import' &&
    request.method === 'GET' &&
    key !== 'steamgriddb' &&
    key !== 'steam'
  ) {
    allowed = await isPlatformEnabledOnServer(key, 'library-import')
  } else {
    allowed = await isPlatformEnabledOnServer(key, 'game-metadata')
  }
  if (!allowed) return Response.json({ error: '该平台未启用此功能' }, { status: 403 })
}
