'use client'

import { EyeIcon, PencilIcon } from 'lucide-react'

import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { cn } from '@/lib/utils'

type EditModeToggleProps = {
  isEditMode: boolean
  onChange: (isEditMode: boolean) => void
  className?: string
}

export function EditModeToggle({ isEditMode, onChange, className }: EditModeToggleProps) {
  return (
    <ToggleGroup
      type="single"
      variant="outline"
      aria-label="切换只读与编辑模式"
      value={isEditMode ? 'edit' : 'readonly'}
      onValueChange={(value) => {
        if (value === 'readonly' || value === 'edit') {
          onChange(value === 'edit')
        }
      }}
      className={cn('bg-background/60 dark:bg-input/30', className)}
    >
      <ToggleGroupItem value="readonly" aria-label="只读模式" className="cursor-pointer gap-1.5">
        <EyeIcon />
        只读
      </ToggleGroupItem>
      <ToggleGroupItem value="edit" aria-label="编辑模式" className="cursor-pointer gap-1.5">
        <PencilIcon />
        编辑
      </ToggleGroupItem>
    </ToggleGroup>
  )
}
