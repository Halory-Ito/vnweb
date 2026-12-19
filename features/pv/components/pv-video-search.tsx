import { Search } from 'lucide-react'
import Link from 'next/link'

import { usePvVideoSearch, type SearchProps } from '../hooks/use-pv-video-search'
import { PvSearchResult } from './pv-search-result'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectValue,
  SelectItem,
} from '@/components/ui/select'

export function PvVideoSearch(props: SearchProps) {
  const {
    platforms,
    platform,
    open,
    changeOpen,
    input,
    setInput,
    submit,
    select,
    query,
    items,
    loadMore,
    observeBottom,
    keyword,
    error,
    isLoading,
    hasPlatformLoadError,
    retryPlatformLoad,
    changeSource,
  } = usePvVideoSearch(props)
  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" className="h-9 shrink-0">
          <Search />
          搜索视频
        </Button>
      </DialogTrigger>
      <DialogContent
        aria-describedby={undefined}
        className="grid max-h-[85dvh] grid-cols-[minmax(0,1fr)] overflow-y-auto p-4 sm:max-w-4xl sm:p-6"
      >
        <DialogHeader>
          <DialogTitle>搜索视频</DialogTitle>
        </DialogHeader>
        {isLoading ? (
          <p role="status">正在加载平台…</p>
        ) : hasPlatformLoadError ? (
          <Button variant="outline" onClick={() => void retryPlatformLoad()}>
            重试加载平台
          </Button>
        ) : !platform ? (
          <Button variant="outline" asChild>
            <Link href="/settings/sync">前往平台设置启用视频解析</Link>
          </Button>
        ) : (
          <>
            <form
              className="flex flex-wrap gap-2"
              onSubmit={(event) => {
                event.preventDefault()
                submit()
              }}
            >
              <Select value={platform} onValueChange={changeSource}>
                <SelectTrigger className="h-9 w-full sm:w-36" aria-label="搜索平台">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {platforms.map((key) => (
                    <SelectItem key={key} value={key}>
                      <img
                        className="size-4 object-contain"
                        src={key === 'steam' ? '/logos/steam.ico' : `/logos/${key}.png`}
                        alt=""
                      />
                      {{ steam: 'Steam', youtube: 'YouTube', bilibili: 'Bilibili' }[key]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                aria-label="视频关键词"
                className="h-9 min-w-0 flex-1"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                maxLength={120}
                placeholder={
                  platform === 'steam'
                    ? '游戏名、Steam AppID 或商店链接'
                    : '游戏名、PV 名称或关键词'
                }
              />
              <Button
                type="submit"
                variant="outline"
                className="h-9"
                disabled={!input.trim() || (query.isFetching && input.trim() === keyword)}
              >
                {query.isLoading ? '搜索中…' : '搜索'}
              </Button>
            </form>
            {error && !query.isFetchNextPageError && (
              <p role="alert" className="text-destructive text-sm">
                {error}
              </p>
            )}
            {query.data && !items.length && !query.hasNextPage && !query.isFetching && (
              <p role="status" className="text-sm">
                未找到相关视频
              </p>
            )}
            {(!!items.length || query.hasNextPage) && (
              <div
                key={platform + ':' + keyword}
                className="grid max-h-[58dvh] grid-cols-1 gap-x-3 gap-y-5 overflow-y-auto overscroll-contain p-1 min-[380px]:grid-cols-2 sm:gap-x-4 md:grid-cols-3"
              >
                {items.map((item) => (
                  <PvSearchResult key={item.url} item={item} onSelect={select} />
                ))}
                {query.hasNextPage && (
                  <div
                    ref={observeBottom}
                    className="col-span-full flex min-h-1 items-center justify-center gap-2 text-sm"
                  >
                    {query.isFetchingNextPage ? (
                      <span role="status" className="py-3">
                        加载中…
                      </span>
                    ) : (
                      (query.isFetchNextPageError ||
                        typeof IntersectionObserver === 'undefined') && (
                        <>
                          {error && <span role="alert">{error}</span>}
                          <Button type="button" variant="outline" size="sm" onClick={loadMore}>
                            {error ? '重试' : '加载更多'}
                          </Button>
                        </>
                      )
                    )}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
