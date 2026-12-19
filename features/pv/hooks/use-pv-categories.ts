import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { useState } from 'react'

import { changePvCategory, getPvListOptions } from '@/api'

import type { PvCategoryChange } from '@/types'

export function usePvCategories(active: string | null, onChange: (value: string | null) => void) {
  const client = useQueryClient()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [editing, setEditing] = useState('')
  const [removing, setRemoving] = useState('')
  const options = useQuery({
    queryKey: ['pv-manage', 'options'],
    queryFn: ({ signal }) => getPvListOptions(signal),
    enabled: open,
    staleTime: 60000,
  })
  const counts = options.data?.categoryCounts ?? {}
  function reset() {
    setName('')
    setEditing('')
    setRemoving('')
    mutation.reset()
  }
  const mutation = useMutation({
    mutationFn: (change: PvCategoryChange) => changePvCategory(change),
    retry: false,
    onSuccess: async (_, change) => {
      if (change.action !== 'create' && active === change.previous)
        onChange(change.action === 'delete' ? null : change.name)
      await client.invalidateQueries({ queryKey: ['pv-manage'] })
      reset()
    },
    onError: async (error) => {
      if (isAxiosError(error) && error.response?.status === 409) {
        setRemoving('')
        await options.refetch()
      }
    },
  })
  const pending = mutation.isPending
  const trimmed = name.trim()
  function submit() {
    if (pending) return
    if (removing) mutation.mutate({ action: 'delete', previous: removing, count: counts[removing] })
    else if (trimmed && trimmed !== editing)
      mutation.mutate(
        editing
          ? { action: 'rename', previous: editing, name: trimmed }
          : { action: 'create', name: trimmed },
      )
  }
  return {
    open,
    changeOpen: (next: boolean) => {
      if (!pending) {
        reset()
        setOpen(next)
      }
    },
    options,
    counts,
    name,
    setName,
    editing,
    removing,
    pending,
    submit,
    reset,
    edit: (item: string) => {
      reset()
      setEditing(item)
      setName(item)
    },
    remove: (item: string) => {
      reset()
      setRemoving(item)
    },
    error: mutation.isError
      ? (isAxiosError(mutation.error) && mutation.error.response?.data?.error) ||
        '分类保存失败，请重试'
      : '',
    valid: !!trimmed && trimmed !== editing && !pending,
  }
}
