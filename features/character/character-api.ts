import { api } from '@/lib/request-utils'

import type {
  CharacterFolderDetailResponse,
  CharacterFoldersResponse,
  CharacterFoldersSort,
  CharacterImportCandidatesResponse,
  CharacterImportRequest,
  CharacterImportResult,
  CharacterMutationPayload,
  CharacterRecord,
} from '@/types/character'

export type Character = {
  id: number
  gameId: number
  vndbId: string
  name: string
  original: string
  description: string
  imageUrl: string
  bloodType: string
  height: number | null
  weight: number | null
  bust: number | null
  waist: number | null
  hips: number | null
  age: number | null
  birthdayMonth: number | null
  birthdayDay: number | null
  sex: string
  gender: string
}

// 根据 gameId 获取角色列表
export async function getCharactersByGameIdApi(gameId: number): Promise<Character[]> {
  const res = await api.request({
    method: 'GET',
    url: '/character',
    params: { gameId },
  })
  return res.data
}

export async function getCharacterFoldersApi(params: {
  page?: number
  pageSize?: number
  signal?: AbortSignal
  includeNsfw: boolean
  keyword?: string
  sort?: CharacterFoldersSort
}): Promise<CharacterFoldersResponse> {
  const res = await api.request<{ data: CharacterFoldersResponse }>({
    method: 'GET',
    url: '/character/folders',
    signal: params.signal,
    params: { ...params, signal: undefined },
  })
  return res.data.data
}

export async function getCharacterFolderDetailApi(
  gameId: number,
): Promise<CharacterFolderDetailResponse> {
  const res = await api.request<{ data: CharacterFolderDetailResponse }>({
    method: 'GET',
    url: `/character/folder/${gameId}`,
  })
  return res.data.data
}

export async function getCharacterImportCandidatesApi(
  includeNsfw: boolean,
): Promise<CharacterImportCandidatesResponse> {
  const res = await api.request<{ data: CharacterImportCandidatesResponse }>({
    method: 'GET',
    url: '/character/import/candidates',
    params: { includeNsfw },
  })
  return res.data.data
}

export async function importGameCharactersApi(
  payload: CharacterImportRequest,
): Promise<CharacterImportResult> {
  const res = await api.request<{ data: CharacterImportResult }>({
    method: 'POST',
    url: '/character/import',
    data: payload,
  })
  return res.data.data
}

export async function createCharacterApi(
  payload: CharacterMutationPayload & { gameId: number },
): Promise<CharacterRecord> {
  const res = await api.request<{ data: CharacterRecord }>({
    method: 'POST',
    url: '/character',
    data: payload,
  })
  return res.data.data
}

export async function updateCharacterApi(
  id: number,
  payload: CharacterMutationPayload,
): Promise<CharacterRecord> {
  const res = await api.request<{ data: CharacterRecord }>({
    method: 'PATCH',
    url: `/character/${id}`,
    data: payload,
  })
  return res.data.data
}

export async function deleteCharacterApi(id: number): Promise<{ deleted: boolean }> {
  const res = await api.request<{ data: { deleted: boolean } }>({
    method: 'DELETE',
    url: `/character/${id}`,
  })
  return res.data.data
}

export async function batchDeleteCharactersApi(ids: number[]): Promise<{ deletedCount: number }> {
  const res = await api.request<{ data: { deletedCount: number } }>({
    method: 'DELETE',
    url: '/character',
    data: { ids },
  })
  return res.data.data
}
