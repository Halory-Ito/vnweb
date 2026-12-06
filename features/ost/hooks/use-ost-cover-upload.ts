'use client'

import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'

import { uploadOstCoverApi } from '@/api'

export function useOstCoverUpload(onUploaded: (url: string) => void) {
  const uploadMutation = useMutation({
    mutationFn: (file: File) => uploadOstCoverApi(file),
    onSuccess: (data) => {
      onUploaded(data.url)
      toast.success('封面已上传')
    },
    onError: (error) => {
      const err = error as { response?: { data?: { error?: string } }; message?: string }
      toast.error(err.response?.data?.error || err.message || '上传封面失败')
    },
  })

  const handleFileSelected = (file: File | null | undefined) => {
    if (!file || uploadMutation.isPending) return
    uploadMutation.mutate(file)
  }

  return {
    isUploading: uploadMutation.isPending,
    handleFileSelected,
  }
}
