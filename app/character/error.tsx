'use client'

import { Button } from '@/components/ui/button'

export default function CharacterErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div className="flex h-full min-h-[50vh] flex-col items-center justify-center gap-4 p-6 text-center">
      <div className="space-y-1">
        <h2 className="text-base font-semibold">角色管理页面加载异常</h2>
        <p role="alert" className="text-destructive text-sm">
          {error.message || '发生未知错误'}
        </p>
      </div>
      <Button type="button" variant="outline" onClick={reset}>
        重试
      </Button>
    </div>
  )
}
