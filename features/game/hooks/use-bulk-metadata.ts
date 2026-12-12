import { useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'

import { batchUpdateGameMetadata } from '@/api'
import { useMetadataProviders } from '@/hooks/use-metadata-providers'
import { metadataImageCategory } from '@/lib/settings/platform-visibility'
export type MergeStrategy = 'replace' | 'merge' | 'append'
type FieldKey =
  | 'date'
  | 'cover'
  | 'icon'
  | 'logo'
  | 'bg'
  | 'summary'
  | 'name'
  | 'nameCn'
  | 'tags'
  | 'nsfw'
  | 'ailases'
  | 'platforms'
  | 'gameType'
  | 'gameEngine'
  | 'music'
  | 'script'
  | 'graphic'
  | 'originalPainter'
  | 'animationProduction'
  | 'developer'
  | 'publisher'
  | 'programmer'

const fieldConfigs: Array<{ key: FieldKey; label: string }> = [
  { key: 'date', label: '发布日期' },
  { key: 'cover', label: '封面' },
  { key: 'icon', label: '图标' },
  { key: 'logo', label: '徽标' },
  { key: 'bg', label: '背景' },
  { key: 'summary', label: '简介' },
  { key: 'name', label: '游戏名称' },
  { key: 'nameCn', label: '中文名称' },
  { key: 'tags', label: '标签' },
  { key: 'nsfw', label: 'NSFW' },
  { key: 'ailases', label: '别名' },
  { key: 'platforms', label: '平台' },
  { key: 'gameType', label: '游戏类型' },
  { key: 'gameEngine', label: '游戏引擎' },
  { key: 'music', label: '音乐' },
  { key: 'script', label: '剧本' },
  { key: 'graphic', label: '美术' },
  { key: 'originalPainter', label: '原画' },
  { key: 'animationProduction', label: '动画制作' },
  { key: 'developer', label: '开发商' },
  { key: 'publisher', label: '发行商' },
  { key: 'programmer', label: '程序' },
]

const createAllFieldsState = () =>
  fieldConfigs.reduce(
    (acc, item) => {
      acc[item.key] = true
      return acc
    },
    {} as Record<FieldKey, boolean>,
  )

export function useBulkMetadata(gameIds: string[], onOpenChange: (open: boolean) => void) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { enabledProviders, activeProvider, setProvider, isPlatformEnabled } =
    useMetadataProviders()
  const availableFields = useMemo(
    () =>
      fieldConfigs.filter(({ key }) => {
        if (key === 'nsfw') return activeProvider === 'bangumi' || activeProvider === 'ymgal'
        const category = metadataImageCategory(activeProvider, key)
        return (
          category === undefined ||
          Boolean(category && activeProvider && isPlatformEnabled(activeProvider, category))
        )
      }),
    [activeProvider, isPlatformEnabled],
  )
  const [strategy, setStrategy] = useState<MergeStrategy>('replace')
  const [queryText, setQueryText] = useState('')
  const [isUpdating, setIsUpdating] = useState(false)
  const [selectedFields, setSelectedFields] =
    useState<Record<FieldKey, boolean>>(createAllFieldsState)

  const selectedFieldKeys = useMemo(
    () => availableFields.map((item) => item.key).filter((key) => Boolean(selectedFields[key])),
    [selectedFields, availableFields],
  )

  const handleToggleField = (key: FieldKey, checked: boolean) => {
    setSelectedFields((prev) => ({
      ...prev,
      [key]: checked,
    }))
  }

  const handleSelectAllFields = () => {
    setSelectedFields(createAllFieldsState())
  }

  const handleClearAllFields = () => {
    setSelectedFields((prev) => {
      const next = { ...prev }
      fieldConfigs.forEach((field) => {
        next[field.key] = false
      })
      return next
    })
  }

  const handleInvertFields = () => {
    setSelectedFields((prev) => {
      const next = { ...prev }
      fieldConfigs.forEach((field) => {
        next[field.key] = !prev[field.key]
      })
      return next
    })
  }

  const handleSubmit = async () => {
    if (!activeProvider) {
      toast.error('请先在「设置 → 平台」开启至少一个数据源')
      return
    }

    if (gameIds.length === 0) {
      return
    }

    if (selectedFieldKeys.length === 0) {
      toast.error('请至少选择一个字段')
      return
    }

    setIsUpdating(true)
    try {
      const result = await batchUpdateGameMetadata({
        gameIds: gameIds.map((id) => Number(id)),
        provider: activeProvider,
        query: queryText.trim(),
        fields: selectedFieldKeys,
        strategy,
      })

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['game'] }),
        queryClient.invalidateQueries({ queryKey: ['game-cards'] }),
        queryClient.invalidateQueries({ queryKey: ['game-sidebar'] }),
        queryClient.invalidateQueries({ queryKey: ['collections'] }),
      ])
      router.refresh()

      toast.success(
        `批量更新完成：成功 ${result.data.updatedCount}，跳过 ${result.data.skippedCount}，失败 ${result.data.failedCount}`,
      )
      onOpenChange(false)
    } catch (error) {
      const err = error as {
        response?: { data?: { error?: string } }
        message?: string
      }
      toast.error(err.response?.data?.error || err.message || '批量更新失败')
    } finally {
      setIsUpdating(false)
    }
  }

  return {
    enabledProviders,
    activeProvider,
    setProvider,
    strategy,
    setStrategy,
    queryText,
    setQueryText,
    isUpdating,
    selectedFields,
    selectedFieldKeys,
    handleToggleField,
    handleSelectAllFields,
    handleClearAllFields,
    handleInvertFields,
    handleSubmit,
    availableFields,
  }
}
