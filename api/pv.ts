import { api } from '@/lib/request-utils'

import type {
  PvCategoryChange,
  PvListPage,
  PvListOptions,
  PvListParams,
  PvWritePayload,
} from '@/types/pv'

export function changePvCategory(data: PvCategoryChange) {
  return api.request({ method: 'POST', url: '/pv/categories', data })
}

export async function getPvManageList(params: PvListParams, signal: AbortSignal) {
  const response = await api.request<{ data: PvListPage }>({
    method: 'GET',
    url: '/pv',
    params: { ...params, category: params.category ?? undefined, limit: 12 },
    signal,
  })
  return response.data.data
}

export async function getPvListOptions(signal: AbortSignal) {
  const response = await api.request<{ data: PvListOptions }>({
    method: 'GET',
    url: '/pv',
    params: { options: 1 },
    signal,
  })
  return response.data.data
}
export const createPvManageItem = async (payload: PvWritePayload) => {
  const response = await api.post('/pv', payload)
  return response.data as {
    data: {
      item: {
        id: number
        gameId: number
        name: string
        url: string
        createdAt: string | null
        updatedAt: string | null
      }
    }
  }
}

export const updatePvManageItem = async (id: number, payload: PvWritePayload) => {
  const response = await api.patch(`/pv/${id}`, payload)
  return response.data as {
    data: {
      updated: boolean
      id: number
    }
  }
}

export const deletePvManageItem = async (id: number) => {
  const response = await api.delete(`/pv/${id}`)
  return response.data as {
    data: {
      deleted: boolean
      id: number
    }
  }
}
