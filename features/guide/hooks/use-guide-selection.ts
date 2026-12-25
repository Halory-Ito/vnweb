'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCallback, useState } from 'react'
import { toast } from 'sonner'

import { deleteGuidesApi, exportGuidesApi, getGuideListApi } from '@/features/guide/guide-api'
import { saveExport } from '@/lib/save-export'

export function useGuideSelection() {
  const queryClient = useQueryClient()
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [isDeleting, setIsDeleting] = useState(false)

  const { mutate: exportSelected, isPending: isExporting } = useMutation({
    mutationFn: async ({ ids, target }: { ids: number[]; target: 'file' | 'clipboard' }) => {
      if (target === 'clipboard') {
        if (!navigator.clipboard) throw new Error('当前环境无法访问剪贴板，请导出到文件')
        if (typeof ClipboardItem !== 'undefined' && navigator.clipboard.write) {
          const text = exportGuidesApi(ids).then(({ blob }) =>
            blob.slice(0, blob.size, 'text/plain'),
          )
          await navigator.clipboard.write([new ClipboardItem({ 'text/plain': text })])
        } else {
          const { blob } = await exportGuidesApi(ids)
          await navigator.clipboard.writeText(await blob.text())
        }
        return true
      }
      const { blob, fileName } = await exportGuidesApi(ids)
      return saveExport(blob, fileName)
    },
    onSuccess: (saved, { ids, target }) => {
      if (target === 'clipboard') {
        toast.success('已复制 ' + ids.length + ' 篇攻略到剪贴板')
        return
      }
      if (saved) toast.success('已导出 ' + ids.length + ' 篇攻略')
    },
    onError: (error) =>
      toast.error(
        error instanceof DOMException
          ? '复制失败，请检查剪贴板权限或导出到文件'
          : error.message || '导出攻略失败',
      ),
  })
  const toggleSelect = useCallback((id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    )
  }, [])

  const clearSelection = useCallback(() => setSelectedIds([]), [])

  const selectAll = useCallback((ids: number[]) => setSelectedIds(ids), [])

  // 删除选中的攻略，成功返回 true
  const deleteSelected = useCallback(async (): Promise<boolean> => {
    if (selectedIds.length === 0) {
      return false
    }

    setIsDeleting(true)
    try {
      const { deleted } = await deleteGuidesApi(selectedIds)

      setSelectedIds([])
      await queryClient.invalidateQueries({ queryKey: ['guide-list'] })
      toast.success(`已删除 ${deleted} 篇攻略`)
      return true
    } catch (error) {
      console.error('删除攻略失败:', error)
      toast.error('删除攻略失败，请稍后重试')
      return false
    } finally {
      setIsDeleting(false)
    }
  }, [queryClient, selectedIds])

  return {
    selectedIds,
    isDeleting,
    isExporting,
    exportSelected: (target: 'file' | 'clipboard') => exportSelected({ ids: selectedIds, target }),
    exportGuides: async (target: 'file' | 'clipboard', keyword?: string) => {
      try {
        const ids =
          selectedIds.length > 0
            ? selectedIds
            : (await getGuideListApi(keyword?.trim() || undefined)).map((item) => item.id)
        if (ids.length === 0) {
          toast.error('暂无攻略可导出')
          return
        }
        exportSelected({ ids, target })
      } catch (error) {
        toast.error(error instanceof Error ? error.message : '导出攻略失败')
      }
    },
    // 已有选中项时，点击卡片本身即视为切换选择
    isSelectionMode: selectedIds.length > 0,
    toggleSelect,
    clearSelection,
    selectAll,
    deleteSelected,
  }
}
