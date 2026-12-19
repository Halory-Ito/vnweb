import { CakeIcon, HistoryIcon } from 'lucide-react'
import Link from 'next/link'

import { useAnniversaries } from '../hooks/use-anniversaries'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

export default function Anniversaries() {
  const query = useAnniversaries()
  if (!query.data)
    return query.isError ? (
      <Button variant="outline" onClick={() => void query.refetch()}>
        重新加载今日记录
      </Button>
    ) : (
      <div className="grid gap-4 sm:grid-cols-2">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    )
  const { birthdays, history } = query.data
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {[
        { title: '角色生日', Icon: CakeIcon, items: birthdays, empty: '暂无生日提醒' },
        {
          title: '那年今日',
          Icon: HistoryIcon,
          items: history,
          empty: '往年今天没有游玩或回忆记录',
        },
      ].map(({ title, Icon, items, empty }) => (
        <Card key={title} variant="outline" className="min-w-0 gap-0 p-4">
          <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold">
            <Icon className="text-primary size-4" />
            {title}
          </h2>
          <div className="max-h-32 overflow-y-auto text-sm">
            {items.length === 0 && <p className="text-muted-foreground py-1">{empty}</p>}
            {items.map((item) => (
              <Link
                key={item.key}
                href={item.href}
                className="hover:bg-muted flex items-center gap-2 rounded-md px-1 py-1.5"
                title={item.label + ' · ' + item.detail}
              >
                {'days' in item && (
                  <span className="text-primary shrink-0 text-xs tabular-nums">
                    {item.days === 0 ? '今天' : item.days + ' 天后'}
                  </span>
                )}
                {'date' in item && (
                  <span className="text-primary text-xs tabular-nums">
                    {String(item.date).slice(0, 4)}
                  </span>
                )}
                <span className="truncate">{item.label}</span>
                <span className="text-muted-foreground ml-auto max-w-1/2 truncate text-xs">
                  {'birthday' in item ? item.birthday : item.detail}
                </span>
              </Link>
            ))}
          </div>
        </Card>
      ))}
    </div>
  )
}
