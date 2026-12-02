'use client'

import { Loader2 } from 'lucide-react'
import { useId } from 'react'

import { useAppAllowedIpsEditor } from '../hooks/use-app-allowed-ips-editor'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

import type { AppSettingsResponse } from '@/lib/settings/app-settings'

type AppAllowedIpsFormProps = {
  savedAllowedIps: string[]
  isParentBusy: boolean
  onSettingsUpdated: (response: AppSettingsResponse) => void
}

export function AppAllowedIpsForm({
  savedAllowedIps,
  isParentBusy,
  onSettingsUpdated,
}: AppAllowedIpsFormProps) {
  const inputId = useId()
  const {
    allowedIpsInput,
    setDraft,
    hasAllowedIpsChanges,
    hasCustomAllowedIps,
    isSaving,
    handleSaveAllowedIps,
    handleResetAllowedIps,
  } = useAppAllowedIpsEditor({
    savedAllowedIps,
    onSettingsUpdated,
  })

  const isDisabled = isParentBusy || isSaving

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        if (hasAllowedIpsChanges && !isDisabled) handleSaveAllowedIps()
      }}
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <Label htmlFor={inputId} className="sm:pt-2">
          允许访问的 IP 地址
        </Label>
        <Textarea
          id={inputId}
          value={allowedIpsInput}
          disabled={isDisabled}
          placeholder="默认允许所有 IP，支持单 IP、CIDR 或通配符（逗号或换行分隔）"
          onChange={(event) => setDraft(event.target.value)}
          className="min-h-20 w-full sm:max-w-md"
        />
      </div>
      <div className="flex flex-wrap justify-end gap-2 pt-1">
        {hasCustomAllowedIps ? (
          <Button
            type="button"
            variant="outline"
            disabled={isDisabled}
            onClick={handleResetAllowedIps}
          >
            恢复默认
          </Button>
        ) : null}
        <Button type="submit" variant="outline" disabled={isDisabled || !hasAllowedIpsChanges}>
          {isSaving ? <Loader2 className="animate-spin" /> : '保存 IP'}
        </Button>
      </div>
    </form>
  )
}
