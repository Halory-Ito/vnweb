'use client'

import { XIcon } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

import type { SelectOption } from '../lib/discover-config'
import type { DiscoverTagOption } from '../types'

type DiscoverSelectFieldProps = {
  label: string
  allLabel: string
  value: string
  options: SelectOption[]
  onChange: (value: string) => void
}

export function DiscoverSelectField({
  label,
  allLabel,
  value,
  options,
  onChange,
}: DiscoverSelectFieldProps) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Select value={value || 'all'} onValueChange={(next) => onChange(next === 'all' ? '' : next)}>
        <SelectTrigger className="w-full" aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{allLabel}</SelectItem>
          {options.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

type DiscoverDateRangeFieldsProps = {
  idPrefix: string
  dateFrom: string
  dateTo: string
  onDateFromChange: (value: string) => void
  onDateToChange: (value: string) => void
}

export function DiscoverDateRangeFields({
  idPrefix,
  dateFrom,
  dateTo,
  onDateFromChange,
  onDateToChange,
}: DiscoverDateRangeFieldsProps) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="space-y-2">
        <Label htmlFor={`${idPrefix}-date-from`}>发售起始日期</Label>
        <Input
          id={`${idPrefix}-date-from`}
          type="date"
          value={dateFrom}
          onChange={(event) => onDateFromChange(event.target.value)}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${idPrefix}-date-to`}>发售截止日期</Label>
        <Input
          id={`${idPrefix}-date-to`}
          type="date"
          value={dateTo}
          onChange={(event) => onDateToChange(event.target.value)}
        />
      </div>
    </div>
  )
}

type DiscoverSelectedTagsProps = {
  tags: DiscoverTagOption[]
  onRemove: (tag: DiscoverTagOption) => void
}

export function DiscoverSelectedTags({ tags, onRemove }: DiscoverSelectedTagsProps) {
  if (tags.length === 0) return null

  return (
    <div className="flex flex-wrap gap-1.5 pt-1">
      {tags.map((tag) => (
        <Badge key={tag.id} variant="outline" className="gap-1 pr-1">
          <span>{tag.name}</span>
          <button
            type="button"
            aria-label={`移除标签 ${tag.name}`}
            onClick={() => onRemove(tag)}
            className="hover:text-foreground cursor-pointer rounded-xs p-0.5"
          >
            <XIcon className="size-3" aria-hidden="true" />
          </button>
        </Badge>
      ))}
    </div>
  )
}
