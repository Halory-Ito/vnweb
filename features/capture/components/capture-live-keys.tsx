import { useQuery, useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'

import { captureHotkeysApi } from '../capture-api'
import { Button } from '@/components/ui/button'

export function CaptureLiveKeys({ token }: { token: string }) {
  const { data } = useQuery({
    queryKey: ['capture', 'keys', token],
    queryFn: () => captureHotkeysApi(token),
    enabled: !!token,
    staleTime: Infinity,
    gcTime: 0,
  })
  const press = useMutation({
    mutationFn: (index: number) => captureHotkeysApi(token, index),
    retry: false,
    networkMode: 'always',
    onError: () => toast.error('未发送按键，请确认共享端已允许控制且目标窗口可用'),
  })
  if (!data?.length) return null
  return (
    <div className="flex min-w-0 gap-2 overflow-x-auto overscroll-contain">
      {data.map(({ name, combo }, index) => (
        <Button
          key={name}
          type="button"
          className="h-9 max-w-40 shrink-0"
          variant="outline"
          title={combo}
          disabled={press.isPending}
          onClick={() => press.mutate(index)}
        >
          <span className="truncate">{name}</span>
        </Button>
      ))}
    </div>
  )
}
