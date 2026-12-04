'use client'

import { Loader2 } from 'lucide-react'
import { useId } from 'react'

import { useAppAllowedIpsEditor } from '../hooks/use-app-allowed-ips-editor'
import { Button } from '@/components/ui/button'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'

import type { AppSettingsResponse } from '@/lib/settings/app-settings'

type AppAllowedIpsFormProps = {
  savedAllowedIps: string[]
  savedBlockedIps: string[]
  isParentBusy: boolean
  onSettingsUpdated: (response: AppSettingsResponse) => void
}

export function AppAllowedIpsForm({
  savedAllowedIps,
  savedBlockedIps,
  isParentBusy,
  onSettingsUpdated,
}: AppAllowedIpsFormProps) {
  const inputId = useId()
  const {
    allowAllMachines,
    handleToggleAllowAllMachines,
    rulesInput,
    setDraft,
    hasRuleChanges,
    hasCustomRules,
    isSaving,
    handleSaveRules,
    handleResetRules,
  } = useAppAllowedIpsEditor({
    savedAllowedIps,
    savedBlockedIps,
    onSettingsUpdated,
  })

  const isDisabled = isParentBusy || isSaving

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        if (hasRuleChanges && !isDisabled) handleSaveRules()
      }}
    >
      <FieldGroup className="gap-4">
        <Field orientation="horizontal" className="min-h-8" data-disabled={isDisabled}>
          <FieldLabel htmlFor={`${inputId}-allow-all`}>是否允许所有机器访问</FieldLabel>
          <Switch
            id={`${inputId}-allow-all`}
            checked={allowAllMachines}
            disabled={isDisabled}
            onCheckedChange={handleToggleAllowAllMachines}
          />
        </Field>
        <Field orientation="vertical" data-disabled={isDisabled}>
          <FieldLabel htmlFor={inputId}>{allowAllMachines ? 'IP 黑名单' : 'IP 白名单'}</FieldLabel>
          <Textarea
            id={inputId}
            value={rulesInput}
            disabled={isDisabled}
            placeholder="填写 IP、CIDR 或通配符，用逗号或换行分隔"
            onChange={(event) => setDraft(event.target.value)}
            className="min-h-20"
          />
        </Field>
        <div className="flex flex-wrap justify-end gap-2 pt-1">
          {hasCustomRules ? (
            <Button
              type="button"
              variant="outline"
              disabled={isDisabled}
              onClick={handleResetRules}
            >
              清空名单
            </Button>
          ) : null}
          <Button type="submit" variant="outline" disabled={isDisabled || !hasRuleChanges}>
            {isSaving && <Loader2 data-icon="inline-start" className="animate-spin" />}
            保存名单
          </Button>
        </div>
      </FieldGroup>
    </form>
  )
}
