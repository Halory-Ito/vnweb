'use client'

import { UserRoundIcon } from 'lucide-react'
import { useState } from 'react'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import {
  CHARACTER_MEASUREMENT_FIELDS,
  CHARACTER_NUMERIC_FIELDS,
  SEX_SELECT_OPTIONS,
  type CharacterFormState,
  type CharacterNumericFieldConfig,
} from '@/features/character/lib/character-format'

type CharacterFormFieldsProps = {
  form: CharacterFormState
  disabled: boolean
  onChange: <K extends keyof CharacterFormState>(key: K, value: CharacterFormState[K]) => void
}

const SEX_FIELDS: Array<{ key: 'sexPublic' | 'sexSpoiler'; label: string }> = [
  { key: 'sexPublic', label: '性别（公开）' },
  { key: 'sexSpoiler', label: '性别（剧透）' },
]

function ImageMiniPreview({ url }: { url: string }) {
  const [failed, setFailed] = useState(false)
  const trimmed = url.trim()

  if (!trimmed || failed) {
    return (
      <div className="bg-muted/40 text-muted-foreground flex size-10 shrink-0 items-center justify-center rounded-md border">
        <UserRoundIcon className="size-4 opacity-50" />
      </div>
    )
  }

  return (
    <img
      src={trimmed}
      alt="角色立绘预览"
      referrerPolicy="no-referrer"
      className="size-10 shrink-0 rounded-md border object-cover object-top"
      onError={() => setFailed(true)}
    />
  )
}

export function CharacterFormFields({ form, disabled, onChange }: CharacterFormFieldsProps) {
  const renderNumericField = (field: CharacterNumericFieldConfig) => (
    <div key={field.key} className="space-y-1.5">
      <Label htmlFor={field.id}>{field.label}</Label>
      <Input
        id={field.id}
        type="number"
        min={field.min}
        max={field.max}
        placeholder={field.placeholder}
        disabled={disabled}
        value={form[field.key]}
        onChange={(e) => onChange(field.key, e.target.value)}
      />
    </div>
  )

  return (
    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
      <div className="space-y-1.5">
        <Label htmlFor="char-name">
          角色名称 <span className="text-destructive">*</span>
        </Label>
        <Input
          id="char-name"
          placeholder="请输入角色名称"
          disabled={disabled}
          value={form.name}
          onChange={(e) => onChange('name', e.target.value)}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="char-original">原名 / 本名</Label>
        <Input
          id="char-original"
          placeholder="日文/原文名"
          disabled={disabled}
          value={form.original}
          onChange={(e) => onChange('original', e.target.value)}
        />
      </div>

      <div className="space-y-1.5 sm:col-span-2">
        <Label htmlFor="char-image">角色立绘 / 头像链接</Label>
        <div className="flex items-center gap-2.5">
          <ImageMiniPreview key={form.imageUrl} url={form.imageUrl} />
          <Input
            id="char-image"
            placeholder="https://... 或 /assets/characters/..."
            disabled={disabled}
            value={form.imageUrl}
            onChange={(e) => onChange('imageUrl', e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="char-blood">血型</Label>
        <Input
          id="char-blood"
          placeholder="例如 A / B / O / AB"
          disabled={disabled}
          value={form.bloodType}
          onChange={(e) => onChange('bloodType', e.target.value)}
        />
      </div>

      {CHARACTER_NUMERIC_FIELDS.map(renderNumericField)}

      <div className="grid grid-cols-3 gap-2.5 sm:col-span-2">
        {CHARACTER_MEASUREMENT_FIELDS.map(renderNumericField)}
      </div>

      {SEX_FIELDS.map((field) => (
        <div key={field.key} className="space-y-1.5">
          <Label>{field.label}</Label>
          <Select
            value={form[field.key]}
            disabled={disabled}
            onValueChange={(value) => onChange(field.key, value)}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SEX_SELECT_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ))}

      <div className="space-y-1.5 sm:col-span-2">
        <Label htmlFor="char-desc">角色简介</Label>
        <Textarea
          id="char-desc"
          rows={4}
          placeholder="请输入角色背景或人物介绍"
          disabled={disabled}
          value={form.description}
          onChange={(e) => onChange('description', e.target.value)}
        />
      </div>
    </div>
  )
}
