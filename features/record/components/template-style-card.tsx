'use client'

import {
  TEMPLATE_PRESETS,
  TEMPLATE_STYLE_FIELDS,
  type TemplateId,
  type TemplateStyleOptionsMap,
} from '../templates'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'

interface TemplateStyleCardProps<K extends TemplateId = TemplateId> {
  templateId: K
  values: TemplateStyleOptionsMap[K]
  onChange: (key: string, value: string | boolean) => void
}

export function TemplateStyleCard({ templateId, values, onChange }: TemplateStyleCardProps) {
  const fields = TEMPLATE_STYLE_FIELDS[templateId]
  const preset = TEMPLATE_PRESETS.find((item) => item.id === templateId)
  const recordValues = values as unknown as Record<string, string | boolean>

  return (
    <Card variant="outline">
      <CardHeader>
        <CardTitle>{preset ? `${preset.name}样式` : '模板样式'}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {fields.map((field) => {
          const fieldId = `tpl-style-${templateId}-${field.key}`
          const currentValue = recordValues[field.key]

          if (field.type === 'color') {
            const colorValue = typeof currentValue === 'string' ? currentValue : '#ffffff'
            return (
              <div key={field.key} className="space-y-2">
                <Label htmlFor={fieldId}>{field.label}</Label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    id={fieldId}
                    value={colorValue}
                    onChange={(e) => onChange(field.key, e.target.value)}
                    className="border-input size-10 cursor-pointer rounded-md border"
                  />
                  <Input
                    value={colorValue}
                    onChange={(e) => onChange(field.key, e.target.value)}
                    className="flex-1 text-sm"
                  />
                </div>
              </div>
            )
          }

          if (field.type === 'switch') {
            return (
              <div key={field.key} className="flex items-center justify-between">
                <Label htmlFor={fieldId} className="cursor-pointer font-normal">
                  {field.label}
                </Label>
                <Switch
                  id={fieldId}
                  checked={Boolean(currentValue)}
                  onCheckedChange={(checked) => onChange(field.key, checked)}
                />
              </div>
            )
          }

          if (field.type === 'select') {
            const selected =
              typeof currentValue === 'string' ? currentValue : field.options[0]?.value
            return (
              <div key={field.key} className="space-y-2">
                <Label htmlFor={fieldId}>{field.label}</Label>
                <Select value={selected} onValueChange={(value) => onChange(field.key, value)}>
                  <SelectTrigger id={fieldId}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {field.options.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )
          }

          const textValue = typeof currentValue === 'string' ? currentValue : ''
          return (
            <div key={field.key} className="space-y-2">
              <Label htmlFor={fieldId}>{field.label}</Label>
              <Input
                id={fieldId}
                value={textValue}
                onChange={(e) => onChange(field.key, e.target.value)}
                placeholder={field.placeholder}
                maxLength={field.maxLength}
              />
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}
