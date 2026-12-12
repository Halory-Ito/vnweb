import axios from 'axios'
import { NextResponse } from 'next/server'

import {
  getBoundThirdPartyAccount,
  getImportedExternalIdSet,
} from '../../third-party-import/_shared'
import { readPlatformSettings, resolveBangumiEndpoints } from '@/lib/server/platform-settings'
import { isPlatformEnabledOnServer } from '@/lib/server/platform-visibility'

type BangumiMeResponse = {
  id?: number
  username?: string
}

type BangumiCollectionSubject = {
  id?: number
  name?: string
  name_cn?: string
  date?: string
  images?: {
    large?: string
    common?: string
    medium?: string
  }
}

type BangumiCollectionItem = {
  subject_id?: number
  type?: number
  rate?: number
  updated_at?: string
  subject?: BangumiCollectionSubject
}

type BangumiCollectionResponse =
  | BangumiCollectionItem[]
  | {
      data?: BangumiCollectionItem[]
      total?: number
      limit?: number
      offset?: number
    }

const USER_AGENT = 'vnweb/1.0'
const PAGE_SIZE = 50
const MAX_ITEMS = 500

const getCurrentBangumiUsername = async (accessToken: string, apiBaseUrl: string) => {
  const response = await axios.get<BangumiMeResponse>(`${apiBaseUrl}/v0/me`, {
    timeout: 10_000,
    maxRedirects: 0,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'User-Agent': USER_AGENT,
    },
  })

  const username = typeof response.data?.username === 'string' ? response.data.username.trim() : ''
  if (!username) {
    throw new Error('无法获取 Bangumi 用户名')
  }

  return username
}

const normalizeCollections = (payload: BangumiCollectionResponse) => {
  if (Array.isArray(payload)) {
    return payload
  }

  if (Array.isArray(payload?.data)) return payload.data
  throw new Error('Bangumi 收藏接口返回了无效的列表数据')
}

const fetchBangumiCollections = async (
  username: string,
  accessToken: string,
  apiBaseUrl: string,
) => {
  const items: BangumiCollectionItem[] = []

  for (let offset = 0; offset < MAX_ITEMS; offset += PAGE_SIZE) {
    const response = await axios.get<BangumiCollectionResponse>(
      `${apiBaseUrl}/v0/users/${encodeURIComponent(username)}/collections`,
      {
        timeout: 10_000,
        maxRedirects: 0,
        params: {
          subject_type: 4,
          limit: PAGE_SIZE,
          offset,
        },
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'User-Agent': USER_AGENT,
        },
      },
    )

    const pageItems = normalizeCollections(response.data)
    if (pageItems.length === 0) {
      break
    }

    items.push(...pageItems)

    if (pageItems.length < PAGE_SIZE) {
      break
    }
  }

  return items
}

const searchBangumiCollectedGames = async () => {
  if (!(await isPlatformEnabledOnServer('bangumi', 'library-import')))
    return Response.json({ error: '该平台的游戏库导入未启用' }, { status: 403 })

  try {
    const account = await getBoundThirdPartyAccount('bangumi')
    if (!account?.accessToken) {
      return NextResponse.json({ error: '请先绑定 Bangumi 账号' }, { status: 400 })
    }

    const { bangumi } = await readPlatformSettings()
    if (bangumi.useMirror && !bangumi.mirrorUrl.trim()) {
      return NextResponse.json(
        { error: '请先在平台设置中填写 Bangumi 接口镜像地址' },
        { status: 400 },
      )
    }

    const { apiUrl } = resolveBangumiEndpoints(bangumi)
    const username = await getCurrentBangumiUsername(account.accessToken, apiUrl)
    const collections = await fetchBangumiCollections(username, account.accessToken, apiUrl)
    const importedIdSet = await getImportedExternalIdSet('bangumi')

    const items = collections
      .map((item) => {
        const subjectId = item.subject?.id ?? item.subject_id ?? null

        if (!subjectId) {
          return null
        }

        const id = String(subjectId)
        const subject = item.subject ?? {}

        return {
          id,
          name: subject.name_cn?.trim() || subject.name?.trim() || `Bangumi Subject ${id}`,
          date: subject.date?.trim() || '',
          coverUrl:
            subject.images?.large?.trim() ||
            subject.images?.common?.trim() ||
            subject.images?.medium?.trim() ||
            '',
          note: item.updated_at?.trim() || '',
          alreadyImported: importedIdSet.has(id),
        }
      })
      .filter(
        (
          item,
        ): item is {
          id: string
          name: string
          date: string
          coverUrl: string
          note: string
          alreadyImported: boolean
        } => item !== null,
      )

    return NextResponse.json({
      data: {
        total: items.length,
        items,
      },
    })
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const status = error.response?.status
      console.error('Search Bangumi collections failed', { status, code: error.code })
      if (status === 401 || status === 403) {
        return NextResponse.json(
          {
            error:
              'Bangumi 拒绝读取收藏，请在平台设置中重新绑定 Bangumi 账号，并检查收藏的访问权限。',
          },
          { status },
        )
      }
      return NextResponse.json(
        {
          error: status
            ? 'Bangumi 收藏读取失败 (HTTP ' + status + ')'
            : 'Bangumi 接口连接失败或超时',
        },
        { status: 502 },
      )
    }
    console.error('Search Bangumi collections failed:', error)
    return NextResponse.json(
      { error: (error as Error).message || 'Bangumi 收藏读取失败' },
      { status: 500 },
    )
  }
}

export { searchBangumiCollectedGames as GET }
