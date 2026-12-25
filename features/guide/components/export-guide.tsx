'use client'

import { ClipboardCopyIcon, UploadIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { BusyLabel } from '@/components/ui/loading'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

type ExportGuideProps = {
  isExporting: boolean
  onExport: (target: 'file' | 'clipboard') => void
}

export default function ExportGuide({ isExporting, onExport }: ExportGuideProps) {
  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="icon"
              disabled={isExporting}
              aria-label="导出攻略"
            >
              <BusyLabel busy={isExporting}>
                <UploadIcon aria-hidden="true" />
              </BusyLabel>
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent>导出攻略</TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => onExport('file')}>
          <UploadIcon />
          导出到文件
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => onExport('clipboard')}>
          <ClipboardCopyIcon />
          复制到剪贴板
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
