import { api } from '@/lib/request-utils'

import type {
  CgFolderDetailResponse,
  CgFoldersResponse,
  CgFoldersSort,
  CgImportDirectoryRequest,
  CgImportDirectoryResult,
  CgMutationPayload,
  CgRecord,
  CgUploadResult,
  CgUrlItemInput,
} from '@/types/cg'

export async function getCgFoldersApi(params: {
  includeNsfw: boolean
  keyword?: string
  sort?: CgFoldersSort
}): Promise<CgFoldersResponse> {
  const res = await api.request<{ data: CgFoldersResponse }>({
    method: 'GET',
    url: '/cg/folders',
    params,
  })
  return res.data.data
}

export async function getCgFolderDetailApi(gameId: number): Promise<CgFolderDetailResponse> {
  const res = await api.request<{ data: CgFolderDetailResponse }>({
    method: 'GET',
    url: `/cg/folder/${gameId}`,
  })
  return res.data.data
}

export async function uploadGameCgsApi(payload: {
  gameId: number
  files: File[]
  category?: string
  source?: string
  description?: string
}): Promise<CgUploadResult> {
  const formData = new FormData()
  formData.append('gameId', String(payload.gameId))
  if (payload.category !== undefined) {
    formData.append('category', payload.category)
  }
  if (payload.source !== undefined) {
    formData.append('source', payload.source)
  }
  if (payload.description !== undefined) {
    formData.append('description', payload.description)
  }
  for (const file of payload.files) {
    formData.append('files', file)
  }

  const res = await api.request<{ data: CgUploadResult }>({
    method: 'POST',
    url: '/cg',
    data: formData,
  })
  return res.data.data
}

export async function addGameCgUrlsApi(payload: {
  gameId: number
  items: CgUrlItemInput[]
  saveToLocal?: boolean
}): Promise<CgUploadResult> {
  const res = await api.request<{ data: CgUploadResult }>({
    method: 'POST',
    url: '/cg',
    data: payload,
  })
  return res.data.data
}

export async function importGameCgsFromDirectoryApi(
  payload: CgImportDirectoryRequest,
): Promise<CgImportDirectoryResult> {
  const res = await api.request<{ data: CgImportDirectoryResult }>({
    method: 'POST',
    url: '/cg/import-directory',
    data: payload,
  })
  return res.data.data
}

export async function updateCgApi(id: number, payload: CgMutationPayload): Promise<CgRecord> {
  const res = await api.request<{ data: CgRecord }>({
    method: 'PATCH',
    url: `/cg/${id}`,
    data: payload,
  })
  return res.data.data
}

export async function batchUpdateCgCategoryApi(
  ids: number[],
  category: string,
): Promise<{ updatedCount: number }> {
  const res = await api.request<{ data: { updatedCount: number } }>({
    method: 'PATCH',
    url: '/cg',
    data: { ids, category },
  })
  return res.data.data
}

export async function deleteCgApi(id: number): Promise<{ deleted: boolean }> {
  const res = await api.request<{ data: { deleted: boolean } }>({
    method: 'DELETE',
    url: `/cg/${id}`,
  })
  return res.data.data
}

export async function batchDeleteCgsApi(ids: number[]): Promise<{ deletedCount: number }> {
  const res = await api.request<{ data: { deletedCount: number } }>({
    method: 'DELETE',
    url: '/cg',
    data: { ids },
  })
  return res.data.data
}
