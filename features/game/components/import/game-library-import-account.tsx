import { useId } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { BusyLabel } from '@/components/ui/loading'
import { LoadingRows } from '@/components/ui/loading'

import type { useGameLibraryImport } from '../../hooks/use-game-library-import'

export function GameLibraryImportAccount({
  state,
}: {
  state: ReturnType<typeof useGameLibraryImport>
}) {
  const uidInputId = useId()
  const { provider, label, account, isSearching, isImporting, isLoadingAccounts, isAccountsError } =
    state

  if (provider === 'steam') {
    return (
      <div className="space-y-2">
        <Label htmlFor={uidInputId}>Steam UID</Label>
        <div className="flex items-center gap-2">
          <Input
            id={uidInputId}
            className="min-w-0"
            inputMode="numeric"
            autoComplete="off"
            placeholder="例如：7656119xxxxxxxxxx"
            value={state.steamUid}
            onChange={(event) => state.setSteamUid(event.target.value)}
            disabled={isSearching || isImporting}
          />
          <Button
            type="button"
            variant="outline"
            disabled={isSearching || isImporting || !state.steamUid.trim()}
            onClick={state.handleSearch}
          >
            <BusyLabel busy={isSearching}>搜索</BusyLabel>
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <div className="text-sm">已绑定账号</div>
      {isLoadingAccounts ? (
        <LoadingRows />
      ) : isAccountsError ? (
        <div className="text-muted-foreground rounded-md border p-3 text-sm">
          账号加载失败，请稍后重试。
        </div>
      ) : account ? (
        <div className="flex items-center justify-between gap-3 rounded-md border px-3 py-2.5 text-sm">
          <div className="min-w-0">
            <div className="truncate font-medium">
              {account.profile?.displayName || account.accountId}
            </div>
            <div className="text-muted-foreground truncate text-xs">ID：{account.accountId}</div>
          </div>
          <Button
            type="button"
            variant="outline"
            className="shrink-0"
            disabled={isSearching || isImporting}
            onClick={state.handleSearch}
          >
            <BusyLabel busy={isSearching}>读取游戏列表</BusyLabel>
          </Button>
        </div>
      ) : (
        <div className="text-muted-foreground rounded-md border p-3 text-sm">
          请先在设置页绑定 {label} 账号。
        </div>
      )}
    </div>
  )
}
