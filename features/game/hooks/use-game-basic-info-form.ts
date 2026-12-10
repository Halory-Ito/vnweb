import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'

import { updateGameInfoById } from '@/api'
import { parseExternalSourceIds } from '@/lib/external-source-ids'

import type { GameDetail } from '@/types'

export const EXTERNAL_SOURCE_PROVIDERS = [
  { value: 'vndb', label: 'VNDB', placeholder: '例如 v27448' },
  { value: 'hltb', label: 'HowLongToBeat', placeholder: '例如 79716' },
  { value: 'steam', label: 'Steam', placeholder: '例如 1230140' },
  { value: 'bangumi', label: 'Bangumi', placeholder: '例如 297208' },
  { value: 'ymgal', label: 'YMGal', placeholder: '例如 35200' },
  { value: 'steamgriddb', label: 'SteamGridDB', placeholder: '例如 5265173' },
] as const

export type ExternalSourceRow = {
  key: string
  provider: string
  externalId: string
}

type FormValues = {
  name: string
  nameCn: string
  date: string
  summary: string
  tags: string
  developer: string
  publisher: string
  gameType: string
  gameEngine: string
  platforms: string
  music: string
  script: string
  graphic: string
  originalPainter: string
  animationProduction: string
  programmer: string
  nsfw: boolean
}

function normalizeProviderValue(provider: string) {
  const normalized = provider.trim().toLowerCase()
  if (normalized === 'bgm') return 'bangumi'
  if (normalized === 'howlongtobeat') return 'hltb'
  return normalized
}

function toExternalSourceRows(raw?: string): ExternalSourceRow[] {
  const entries = parseExternalSourceIds(raw) ?? []
  return entries.map((entry, index) => ({
    key: `init-${index}-${entry.provider}-${entry.externalId}`,
    provider: normalizeProviderValue(entry.provider),
    externalId: entry.externalId.trim(),
  }))
}

function serializeExternalSourceRows(rows: ExternalSourceRow[]): string {
  const dedup = new Set<string>()
  const segments: string[] = []

  for (const row of rows) {
    const provider = row.provider.trim()
    const externalId = row.externalId.trim()
    if (!provider || !externalId) continue
    const segment = `${provider}:${externalId}`
    if (dedup.has(segment)) continue
    dedup.add(segment)
    segments.push(segment)
  }

  return segments.join(';')
}

export function useGameBasicInfoForm(game: GameDetail) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const rowSeqRef = useRef(0)
  const [draft, setDraft] = useState<Partial<FormValues>>({})
  const [sourceRowsDraft, setSourceRowsDraft] = useState<ExternalSourceRow[] | null>(null)

  const initialSourceRows = useMemo(
    () => toExternalSourceRows(game.externalSourceIds),
    [game.externalSourceIds],
  )
  const externalSourceRows = sourceRowsDraft ?? initialSourceRows

  const formValues: FormValues = {
    name: game.name || '',
    nameCn: game.nameCn || '',
    date: game.date || '',
    summary: game.summary || '',
    tags: (game.tags || []).join(', '),
    developer: game.developer || '',
    publisher: game.publisher || '',
    gameType: game.gameType || '',
    gameEngine: game.gameEngine || '',
    platforms: (game.platforms || []).join(', '),
    music: game.music || '',
    script: game.script || '',
    graphic: game.graphic || '',
    originalPainter: game.originalPainter || '',
    animationProduction: game.animationProduction || '',
    programmer: game.programmer || '',
    nsfw: Boolean(game.nsfw),
    ...draft,
  }

  const setField = <K extends keyof FormValues>(key: K, value: FormValues[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
  }

  const addExternalSourceRow = (provider?: string, externalId = '') => {
    const normalizedProvider = provider ? normalizeProviderValue(provider) : ''
    const trimmedId = externalId.trim()

    if (normalizedProvider && trimmedId) {
      const exists = externalSourceRows.some(
        (row) =>
          normalizeProviderValue(row.provider) === normalizedProvider &&
          row.externalId.trim() === trimmedId,
      )
      if (exists) return
    }

    const used = new Set(externalSourceRows.map((row) => row.provider))
    const nextProvider =
      normalizedProvider ||
      EXTERNAL_SOURCE_PROVIDERS.find((item) => !used.has(item.value))?.value ||
      EXTERNAL_SOURCE_PROVIDERS[0].value
    rowSeqRef.current += 1
    setSourceRowsDraft([
      ...externalSourceRows,
      { key: `row-${rowSeqRef.current}`, provider: nextProvider, externalId: trimmedId },
    ])
  }

  const updateExternalSourceRow = (
    key: string,
    patch: Partial<Pick<ExternalSourceRow, 'provider' | 'externalId'>>,
  ) => {
    setSourceRowsDraft(
      externalSourceRows.map((row) => (row.key === key ? { ...row, ...patch } : row)),
    )
  }

  const removeExternalSourceRow = (key: string) => {
    setSourceRowsDraft(externalSourceRows.filter((row) => row.key !== key))
  }

  const save = useMutation({
    mutationFn: () =>
      updateGameInfoById(game.id, {
        name: formValues.name,
        nameCn: formValues.nameCn,
        date: formValues.date,
        externalSourceIds: serializeExternalSourceRows(externalSourceRows),
        summary: formValues.summary,
        tags: formValues.tags
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean),
        developer: formValues.developer,
        publisher: formValues.publisher,
        gameType: formValues.gameType,
        gameEngine: formValues.gameEngine,
        platforms: formValues.platforms
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean),
        music: formValues.music,
        script: formValues.script,
        graphic: formValues.graphic,
        originalPainter: formValues.originalPainter,
        animationProduction: formValues.animationProduction,
        programmer: formValues.programmer,
        nsfw: formValues.nsfw,
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['game'] }),
        queryClient.invalidateQueries({ queryKey: ['game-average-playtime', game.id] }),
        queryClient.invalidateQueries({ queryKey: ['game-cards'] }),
        queryClient.invalidateQueries({ queryKey: ['game-sidebar'] }),
        queryClient.invalidateQueries({ queryKey: ['collections'] }),
      ])
      router.refresh()
      toast.success('基本信息已更新')
      setDraft({})
      setSourceRowsDraft(null)
    },
    onError: (error: Error & { response?: { data?: { error?: string } } }) => {
      toast.error(error.response?.data?.error || error.message || '更新失败')
    },
  })

  return {
    formValues,
    setField,
    externalSourceRows,
    addExternalSourceRow,
    updateExternalSourceRow,
    removeExternalSourceRow,
    isSaving: save.isPending,
    handleSave: save.mutate,
  }
}
