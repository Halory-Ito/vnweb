import { Pencil, Trash2, Plus, Check } from 'lucide-react'

import { useCaptureHotkeys } from '../hooks/use-capture-hotkeys'
import { selectableKeys } from '../lib/capture-hotkeys'
import { Button } from '@/components/ui/button'
import { FieldSet, FieldLegend } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectGroup,
  SelectItem,
} from '@/components/ui/select'

import type { useCaptureSettings } from '../hooks/use-capture-settings'

export function CaptureHotkeyFields({
  preferences,
}: {
  preferences: ReturnType<typeof useCaptureSettings>
}) {
  const { bindings, saveKeys } = preferences
  const form = useCaptureHotkeys(bindings, saveKeys)
  return (
    <FieldSet className="gap-2">
      <FieldLegend variant="label">局域网组合键</FieldLegend>
      {bindings.map(({ name, combo }, index) => (
        <div key={name} className="flex items-center gap-2">
          <span className="min-w-0 flex-1 truncate">{name}</span>
          <span className="text-muted-foreground text-sm">{combo}</span>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            aria-label={'编辑 ' + name}
            onClick={() => form.edit(index)}
          >
            <Pencil />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            aria-label={'删除 ' + name}
            onClick={() => form.remove(index)}
          >
            <Trash2 />
          </Button>
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        <Input
          aria-label="按钮名称"
          className="h-9 min-w-28 flex-1"
          maxLength={24}
          value={form.name}
          placeholder="按钮名称"
          onChange={(e) => form.setName(e.target.value)}
        />
        <Input
          aria-label="录入组合键"
          className="h-9 min-w-36 flex-1"
          readOnly
          placeholder="按下组合键"
          value={form.combo}
          onKeyDown={form.record}
          onKeyUp={(e) => form.release(e.code)}
          onBlur={form.clearHeld}
        />
        <Select value="" onValueChange={form.selectKey}>
          <SelectTrigger aria-label="逐个添加按键" className="h-9">
            <SelectValue placeholder="选键" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="clear">清空按键</SelectItem>
              {selectableKeys.map((key) => (
                <SelectItem key={key} value={key} disabled={form.combo.split('+').includes(key)}>
                  {key}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
        <Button
          type="button"
          variant="outline"
          className="h-9"
          disabled={!form.name.trim() || !form.combo}
          onClick={form.submit}
        >
          {form.editing === null ? (
            <>
              <Plus />
              添加
            </>
          ) : (
            <>
              <Check />
              保存
            </>
          )}
        </Button>
        {form.editing !== null && (
          <Button type="button" variant="ghost" onClick={() => form.edit(null)}>
            取消
          </Button>
        )}
      </div>
    </FieldSet>
  )
}
