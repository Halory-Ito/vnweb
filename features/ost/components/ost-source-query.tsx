import { Loader2Icon, SearchIcon, XIcon } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

import type { useOstForm } from '../hooks/use-ost-form'

const QUERY_LABEL = {
  search: '搜索 OST 专辑',
  album: '专辑 ID',
  playlist: '网易云用户 ID',
  collection: '网易云用户 ID',
} as const

const QUERY_PLACEHOLDER = {
  search: '输入专辑、游戏或艺术家名称搜索...',
  album: '例如 12345, 67890',
  playlist: '留空则读取当前登录账号',
  collection: '留空则读取当前登录账号',
} as const

export function OstSourceQuery({
  state,
  disabled,
}: {
  state: ReturnType<typeof useOstForm>
  disabled: boolean
}) {
  const { form, mode, runSearch } = state
  const isBusy = disabled || state.isBusy
  const needsUid = mode === 'playlist' || mode === 'collection'
  const invalidPlaylistUid = needsUid && Boolean(form.searchKeyword.trim()) && !state.canSearch
  const invalid = mode === 'album' ? state.hasInvalidIds : invalidPlaylistUid

  return (
    <div className="space-y-2">
      <Label htmlFor="ost-search">{QUERY_LABEL[mode]}</Label>
      <div className="flex gap-2">
        <Input
          id="ost-search"
          className="min-w-0"
          aria-invalid={invalid}
          aria-describedby={mode === 'album' || invalidPlaylistUid ? 'ost-id-hint' : undefined}
          placeholder={QUERY_PLACEHOLDER[mode]}
          value={form.searchKeyword}
          disabled={isBusy}
          onChange={(event) => state.changeSearchInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
              event.preventDefault()
              if (!isBusy) runSearch()
            }
          }}
        />
        <Button variant="outline" disabled={isBusy || !state.canSearch} onClick={runSearch}>
          {state.isBusy ? (
            <Loader2Icon className="size-4 animate-spin" />
          ) : (
            <SearchIcon className="size-4" />
          )}
          {mode === 'search' ? '搜索' : '读取'}
        </Button>
      </div>
      {mode === 'album' && (
        <>
          <p
            id="ost-id-hint"
            className={
              state.hasInvalidIds ? 'text-destructive text-sm' : 'text-muted-foreground text-sm'
            }
          >
            {state.hasInvalidIds ? '请输入有效的专辑 ID' : '多个专辑 ID 用逗号分隔'}
          </p>
          {state.ids.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {state.ids.map((id) => (
                <Badge key={id} variant="outline" className="h-auto max-w-full gap-1">
                  <span className="min-w-0 truncate" title={id}>
                    {id}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    aria-label={`移除 ID ${id}`}
                    disabled={isBusy}
                    onClick={() =>
                      state.changeSearchInput(state.ids.filter((value) => value !== id).join(', '))
                    }
                  >
                    <XIcon />
                  </Button>
                </Badge>
              ))}
            </div>
          )}
        </>
      )}
      {invalidPlaylistUid && (
        <p id="ost-id-hint" className="text-destructive text-sm">
          请输入有效的网易云用户 ID
        </p>
      )}
    </div>
  )
}
