import { usePvDetails } from '../hooks/use-pv-details'
import { getPvCategories } from '../lib/pv-categories'
import { getPvSource } from '../lib/pv-library'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

import type { PvMetadata } from '@/types/pv'

export function PvMetadataFields({
  url,
  value,
  categories = [],
  onChange,
}: {
  url: string
  value: PvMetadata
  categories?: string[]
  onChange: (value: PvMetadata) => void
}) {
  usePvDetails(url, value, onChange)
  return (
    <FieldGroup className="grid grid-cols-2 gap-3">
      <Field>
        <FieldLabel htmlFor="pv-category">分类</FieldLabel>
        <Select
          value={value.category || 'uncategorized'}
          onValueChange={(category) =>
            onChange({ ...value, category: category === 'uncategorized' ? '' : category })
          }
        >
          <SelectTrigger id="pv-category" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="uncategorized">未分类</SelectItem>
            {getPvCategories(categories, value.category).map((name) => (
              <SelectItem key={name} value={name}>
                {name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field>
        <FieldLabel htmlFor="pv-duration">时长（秒）</FieldLabel>
        <Input
          id="pv-duration"
          type="number"
          min={1}
          max={359999}
          value={value.duration ?? ''}
          onChange={(event) => onChange({ ...value, duration: event.target.valueAsNumber || null })}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="pv-date">
          发布日期{!value.publishedAt && value.year ? '（' + value.year + '）' : ''}
        </FieldLabel>
        <Input
          className="min-w-0"
          id="pv-date"
          type="date"
          value={value.publishedAt ?? ''}
          onChange={(e) =>
            onChange({ ...value, publishedAt: e.target.value, year: e.target.value.slice(0, 4) })
          }
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="pv-source">来源</FieldLabel>
        <Input id="pv-source" readOnly value={url ? getPvSource(url) : ''} />
      </Field>
    </FieldGroup>
  )
}
