import axios, { type AxiosRequestConfig } from 'axios'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

import { checkGameLookup } from '@/lib/server/platform-visibility'
import { BANGUMI_OFFICIAL_API_URL } from '@/lib/settings/bangumi-settings'
import { BGMClient } from '@/lib/vndb-client'

const subject = z
  .object({
    id: z.number().int().positive(),
    name: z.string().nullish(),
    name_cn: z.string().nullish(),
    date: z.string().nullish(),
    summary: z.string().nullish(),
    images: z.object({ large: z.string().nullish() }).nullish(),
    tags: z.array(z.object({ name: z.string().nullish() })).nullish(),
    infobox: z
      .array(
        z.object({
          key: z.string(),
          value: z.union([z.string(), z.array(z.object({ v: z.string() }))]).nullish(),
        }),
      )
      .nullish(),
  })
  .refine((item) => Boolean(item.name?.trim() || item.name_cn?.trim()))

const searchResult = z.object({
  data: z.array(subject),
  total: z.number().int().nonnegative().optional(),
})

function source(baseURL?: string) {
  return baseURL && baseURL !== BANGUMI_OFFICIAL_API_URL ? 'Bangumi 镜像' : 'Bangumi'
}

function failure(error: string, status: number) {
  return NextResponse.json({ error }, { status })
}

async function requestSubjects(config: AxiosRequestConfig) {
  const search = config.method === 'POST'
  try {
    const response = await BGMClient.request<unknown>({ ...config, timeout: 15000 })
    const schema = search ? searchResult : subject
    if (!schema.safeParse(response.data).success) {
      return failure(`${source(response.config.baseURL)}返回的数据格式异常`, 502)
    }
    return NextResponse.json(response.data)
  } catch (error) {
    if (!axios.isAxiosError(error)) return failure('Bangumi 请求失败，请稍后重试', 500)
    const label = source(error.config?.baseURL)
    const status = error.response?.status
    if (status === 403) return failure(`${label}拒绝访问（403）`, 403)
    if (status === 429) return failure(`${label}请求过于频繁，请稍后重试（429）`, 429)
    if (status === 404 && !search) return failure('未找到对应的游戏信息，请检查游戏 ID', 404)
    if (status)
      return failure(`${label}服务异常（${status}）`, status >= 400 && status <= 599 ? status : 502)
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return failure(`${label}请求超时，请稍后重试`, 504)
    }
    return failure(
      `无法连接 ${label}，请检查${label === 'Bangumi' ? '网络连接' : '镜像地址或网络连接'}`,
      502,
    )
  }
}

export async function POST(req: NextRequest) {
  const denied = await checkGameLookup(req, 'bangumi')
  if (denied) return denied

  const data = await req.json().catch(() => null)
  if (!data) return failure('搜索参数无效', 400)
  const params = req.nextUrl.searchParams
  return requestSubjects({
    method: 'POST',
    url: '/v0/search/subjects',
    data,
    params: { offset: params.get('offset') || '0', limit: params.get('limit') || '10' },
  })
}

export async function GET(req: NextRequest) {
  const denied = await checkGameLookup(req, 'bangumi')
  if (denied) return denied

  const id = req.nextUrl.searchParams.get('id')
  if (!id || !/^\d+$/.test(id)) return failure('请输入有效的 Bangumi 游戏 ID', 400)
  return requestSubjects({ method: 'GET', url: `/v0/subjects/${id}` })
}
