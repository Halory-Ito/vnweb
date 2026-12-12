'use client'
import { PlusIcon, Trash2Icon } from 'lucide-react'

import {
  EXTERNAL_SOURCE_PROVIDERS,
  type ExternalSourceRow,
} from '../hooks/use-game-basic-info-form'
import { useExternalProviders } from '../hooks/use-game-external-source-search'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

type GameExternalSourceIdsEditorProps = {
  rows: ExternalSourceRow[]
  disabled?: boolean
  onAdd: () => void
  onUpdate: (
    key: string,
    patch: Partial<Pick<ExternalSourceRow, 'provider' | 'externalId'>>,
  ) => void
  onRemove: (key: string) => void
}

const providerPlaceholderMap = new Map<string, string>(
  EXTERNAL_SOURCE_PROVIDERS.map((item) => [item.value, item.placeholder]),
)

export function GameExternalSourceIdsEditor({
  rows,
  disabled,
  onAdd,
  onUpdate,
  onRemove,
}: GameExternalSourceIdsEditorProps) {
  const providers = useExternalProviders()
  return (
    <div className="flex min-w-0 flex-col gap-2 text-sm sm:col-span-2">
      <div className="flex items-center justify-between gap-2">
        <span>外部数据源 ID</span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || !providers.length}
          onClick={onAdd}
        >
          <PlusIcon className="size-3.5" />
          添加
        </Button>
      </div>
      {rows.length > 0 ? (
        <div className="flex min-w-0 flex-col gap-2">
          {rows.map((row) => {
            const hasCustomProvider =
              Boolean(row.provider) && !providers.some((item) => item.value === row.provider)
            const placeholder = providerPlaceholderMap.get(row.provider) ?? '输入数据源 ID'

            return (
              <div
                key={row.key}
                className="grid min-w-0 grid-cols-[minmax(7.5rem,9.5rem)_minmax(0,1fr)_auto] items-center gap-2"
              >
                <Select
                  value={row.provider}
                  disabled={disabled}
                  onValueChange={(value) => onUpdate(row.key, { provider: value })}
                >
                  <SelectTrigger className="w-full" aria-label="选择数据源">
                    <SelectValue placeholder="选择数据源" />
                  </SelectTrigger>
                  <SelectContent>
                    {providers.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                    {hasCustomProvider ? (
                      <SelectItem disabled value={row.provider}>
                        {EXTERNAL_SOURCE_PROVIDERS.find((item) => item.value === row.provider)
                          ?.label ?? row.provider}
                      </SelectItem>
                    ) : null}
                  </SelectContent>
                </Select>
                <Input
                  value={row.externalId}
                  disabled={disabled}
                  aria-label="数据源 ID"
                  placeholder={placeholder}
                  onChange={(event) => onUpdate(row.key, { externalId: event.target.value })}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  disabled={disabled}
                  aria-label="删除外部数据源"
                  onClick={() => onRemove(row.key)}
                >
                  <Trash2Icon className="size-4" />
                </Button>
              </div>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}
