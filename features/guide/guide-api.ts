import { validateGuideJson } from './import-guide-schema'
import { resolveDownloadFileName } from '@/lib/download-file-name'
import { api } from '@/lib/request-utils'

import type { GuideJsonInput } from './import-guide-schema'

export type GuideSearchResult = {
  uid: string
  cover: string
  name: {
    'zh-cn': string
    'en-us': string
    'ja-jp': string
  }
  developer: string
  romaji: string
  tags: string[]
  level: number
  tips: string[]
  routes: GuideRoute[]
}

export type GuideRoute = {
  id: string
  name: string
  endings: GuideEnding[]
}

export type GuideEnding = {
  id: string
  name: string
  type: string
  cover?: string
  steps: GuideStep[]
  requirements?: string
}

export type GuideStep = {
  id: string
  type: string
  content: string
  group?: string
  prefix?: string
  subfix?: string
  finished?: boolean
}

export type GuideSearchResponse = {
  total: number
  list: GuideSearchResult[]
  page: number
  pageSize: number
}

export type ImportGuideParams = {
  gameId: number
  guide: GuideSearchResult
  overwrite?: boolean
}

export type GuideData = {
  id: number
  gameId: number
  name: string
  cover: string
  level: number
  tips: string[]
  finished: boolean
  routes: GuideRouteWithProgress[]
}

export type GuideRouteWithProgress = GuideRoute & {
  id: string
  finished: boolean
  endings: GuideEndingWithProgress[]
}

export type GuideEndingWithProgress = GuideEnding & {
  id: string
  finished: boolean
  steps: GuideStepWithProgress[]
}

export type GuideStepWithProgress = GuideStep & {
  id: string
  finished: boolean
}

export type UpdateGuideProgressParams = {
  type: 'step' | 'ending' | 'route' | 'guide'
  id: number
  finished: boolean
}

export type GuideListItem = {
  id: number
  gameId: number
  name: string
  cover: string
  totalSteps: number
  completedSteps: number
  percentage: number
}

export type GuideListPage = {
  items: GuideListItem[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

// 下拉用：路线选项（带所属攻略名）
export type GuideRouteOption = {
  id: string
  name: string
  guideId: number
  guideName: string
}

// 下拉用：结局选项（带所属路线与攻略名）
export type GuideEndingOption = {
  id: string
  name: string
  type: string
  routeId: number
  routeName: string
  guideId: number
  guideName: string
}

export type CreateRouteParams = {
  guideId: number
  name: string
}

export type CreateEndingParams = {
  routeId: number
  name: string
  type: string
}

export type CreateStepParams = {
  endingId: number
  type: string
  content: string
  group?: string
  prefix?: string
  subfix?: string
}

// 搜索攻略
export async function searchGuidesApi(
  keyword: string,
  page = 1,
  pageSize = 12,
): Promise<GuideSearchResponse> {
  const res = await api.request({
    method: 'GET',
    url: '/guide/search',
    params: { q: keyword, page, pageSize },
  })
  return res.data
}

// 导入攻略
export async function importGuideApi(params: ImportGuideParams): Promise<void> {
  await api.request({
    method: 'POST',
    url: '/guide/import',
    data: params,
  })
}

// 获取游戏攻略
export async function getGuideApi(gameId: number): Promise<GuideData | null> {
  const res = await api.request({
    method: 'GET',
    url: `/guide/${gameId}`,
  })
  return res.data
}

// 更新攻略进度
export async function updateGuideProgressApi(
  gameId: number,
  params: UpdateGuideProgressParams,
): Promise<void> {
  await api.request({
    method: 'PATCH',
    url: `/guide/${gameId}/progress`,
    data: params,
  })
}

// 获取攻略列表
export async function getGuideListApi(keyword?: string): Promise<GuideListItem[]> {
  const res = await api.request({
    method: 'GET',
    url: '/guide/list',
    params: keyword ? { keyword } : undefined,
  })
  return res.data
}

export async function getGuideListPageApi(
  params: {
    keyword?: string
    page: number
    pageSize: number
  },
  signal?: AbortSignal,
): Promise<GuideListPage> {
  const res = await api.request<{ data?: GuideListPage } & GuideListPage>({
    method: 'GET',
    url: '/guide/list',
    signal,
    params: {
      page: params.page,
      pageSize: params.pageSize,
      ...(params.keyword ? { keyword: params.keyword } : {}),
    },
  })
  return res.data
}

// 更新路线排序
export async function updateRouteSortApi(
  routes: { id: number; sortOrder: number }[],
): Promise<void> {
  await api.request({
    method: 'PATCH',
    url: '/guide/route/sort',
    data: { routes },
  })
}

// 新增路线
export async function createRouteApi(params: CreateRouteParams): Promise<{ id: string }> {
  const res = await api.request({
    method: 'POST',
    url: '/guide/route',
    data: params,
  })
  return res.data
}

// 获取路线下拉选项（可按攻略过滤）
export async function getRouteOptionsApi(guideId?: number): Promise<GuideRouteOption[]> {
  const res = await api.request({
    method: 'GET',
    url: '/guide/routes',
    params: guideId ? { guideId } : undefined,
  })
  return res.data
}

// 新增结局
export async function createEndingApi(params: CreateEndingParams): Promise<{ id: string }> {
  const res = await api.request({
    method: 'POST',
    url: '/guide/ending',
    data: params,
  })
  return res.data
}

// 获取结局下拉选项（可按攻略过滤）
export async function getEndingOptionsApi(guideId?: number): Promise<GuideEndingOption[]> {
  const res = await api.request({
    method: 'GET',
    url: '/guide/endings',
    params: guideId ? { guideId } : undefined,
  })
  return res.data
}

// 新增步骤
export async function createStepApi(params: CreateStepParams): Promise<{ id: string }> {
  const res = await api.request({
    method: 'POST',
    url: '/guide/step',
    data: params,
  })
  return res.data
}

// 获取路线信息
export async function getRouteApi(
  routeId: string,
): Promise<{ id: string; name: string; finished: boolean } | null> {
  const res = await api.request({
    method: 'GET',
    url: `/guide/route/${routeId}`,
  })
  return res.data
}

// 获取路线的结局列表
export async function getEndingsApi(routeId: string): Promise<GuideEndingWithProgress[]> {
  const res = await api.request({
    method: 'GET',
    url: `/guide/route/${routeId}/endings`,
  })
  return res.data
}

// 获取结局信息
export async function getEndingApi(endingId: string): Promise<{
  id: string
  name: string
  type: string
  finished: boolean
  requirements?: string
  cover?: string
} | null> {
  const res = await api.request({
    method: 'GET',
    url: `/guide/ending/${endingId}`,
  })
  return res.data
}

// 获取结局的步骤列表
export async function getStepsApi(endingId: string): Promise<GuideStepWithProgress[]> {
  const res = await api.request({
    method: 'GET',
    url: `/guide/ending/${endingId}/steps`,
  })
  return res.data
}

// 获取步骤信息
export async function getStepApi(stepId: string): Promise<{
  id: string
  type: string
  content: string
  group?: string
  prefix?: string
  subfix?: string
  finished: boolean
} | null> {
  const res = await api.request({
    method: 'GET',
    url: `/guide/step/${stepId}`,
  })
  return res.data
}

// 更新路线
export async function updateRouteApi(routeId: string, data: { name: string }): Promise<void> {
  await api.request({
    method: 'PATCH',
    url: `/guide/route/${routeId}`,
    data,
  })
}

// 更新结局
export async function updateEndingApi(
  endingId: string,
  data: { name: string; type?: string; requirements?: string; cover?: string },
): Promise<void> {
  await api.request({
    method: 'PATCH',
    url: `/guide/ending/${endingId}`,
    data,
  })
}

// 更新步骤
export async function updateStepApi(
  stepId: string,
  data: { type?: string; content: string; group?: string; prefix?: string; subfix?: string },
): Promise<void> {
  await api.request({
    method: 'PATCH',
    url: `/guide/step/${stepId}`,
    data,
  })
}

// 更新攻略
export async function updateGuideApi(
  gameId: number,
  data: { name?: string; level?: number; tips?: string[] },
): Promise<void> {
  await api.request({
    method: 'PATCH',
    url: `/guide/${gameId}`,
    data,
  })
}

// 删除攻略（支持批量）
export async function deleteGuidesApi(ids: number[]): Promise<{ deleted: number }> {
  const res = await api.request({
    method: 'DELETE',
    url: '/guide',
    params: { ids: ids.join(',') },
  })
  return res.data
}

// 获取游戏角色列表
export async function getGameCharactersApi(
  gameId: number,
): Promise<{ id: string; name: string; original: string; imageUrl: string }[]> {
  const res = await api.request({
    method: 'GET',
    url: '/db/vndb/characters',
    params: { gameId },
  })
  return res.data?.items || []
}

export { validateGuideJson, type GuideJsonInput }

export async function exportGuidesApi(ids: number[]) {
  const response = await api.request<Blob>({
    method: 'POST',
    url: '/guide/export',
    data: { ids },
    responseType: 'blob',
    validateStatus: (status) => status === 200 || status === 409 || status === 422,
  })
  if (response.status !== 200) throw new Error(JSON.parse(await response.data.text()).error)
  return {
    blob: response.data,
    fileName: resolveDownloadFileName(
      response.headers as Record<string, unknown>,
      ids.length === 1 ? 'vnweb-guide.json' : 'vnweb-guides.json',
    ),
  }
}
