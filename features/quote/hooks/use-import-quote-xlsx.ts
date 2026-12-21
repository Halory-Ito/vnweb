import { useMutation, useQueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { useRef } from 'react'
import { toast } from 'sonner'

import { importQuoteXlsxApi } from '@/api'

export function useImportQuoteXlsx() {
  const input = useRef<HTMLInputElement>(null)
  const client = useQueryClient()
  const { mutate, isPending } = useMutation({
    mutationFn: importQuoteXlsxApi,
    onSuccess: async ({ imported, duplicates, skipped, issues }) => {
      const notify = skipped ? toast.warning : toast.success
      notify('已导入 ' + imported + ' 条，重复 ' + duplicates + ' 条，跳过 ' + skipped + ' 条', {
        description: issues.join('；'),
        duration: skipped ? 10000 : 4000,
      })
      if (imported)
        await Promise.all(
          ['quote-manage', 'game-quotes', 'character-quotes', 'random-quote'].map((key) =>
            client.invalidateQueries({ queryKey: [key] }),
          ),
        )
    },
    onError: (error) =>
      toast.error((isAxiosError(error) && error.response?.data?.error) || '导入摘录失败'),
  })
  function selectFile() {
    const file = input.current?.files?.[0]
    if (!file || isPending) return
    input.current!.value = ''
    if (!/\.xlsx$/i.test(file.name) || file.size > 10 * 1024 * 1024) {
      toast.error('请选择不超过 10 MB 的 XLSX 文件')
      return
    }
    mutate(file)
  }
  return { input, selectFile, isPending }
}
