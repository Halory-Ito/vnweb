import Link from 'next/link'

import { Button } from '@/components/ui/button'
import { Empty, EmptyContent, EmptyHeader, EmptyTitle } from '@/components/ui/empty'

export function DiscoverPlatformEmpty({
  failed,
  onRetry,
}: {
  failed: boolean
  onRetry: () => void
}) {
  return (
    <div className="flex h-full w-full items-center justify-center p-4 sm:p-5">
      <Empty className="dark:border-input dark:bg-input/20 max-w-md rounded-xl border py-10">
        <EmptyHeader>
          <EmptyTitle>{failed ? '平台设置加载失败' : '未启用外部游戏库平台'}</EmptyTitle>
        </EmptyHeader>
        <EmptyContent>
          {failed ? (
            <Button variant="outline" onClick={onRetry}>
              重试
            </Button>
          ) : (
            <Button asChild variant="outline">
              <Link href="/settings/sync">前往平台设置</Link>
            </Button>
          )}
        </EmptyContent>
      </Empty>
    </div>
  )
}
