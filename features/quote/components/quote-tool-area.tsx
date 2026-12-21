'use client'

import {
  CheckIcon,
  FileSpreadsheetIcon,
  UploadIcon,
  Loader2Icon,
  PlusIcon,
  SearchIcon,
  SlidersHorizontalIcon,
} from 'lucide-react'
import { motion } from 'motion/react'

import { useImportQuoteXlsx } from '../hooks/use-import-quote-xlsx'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
} as const

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] as const },
  },
} as const

type QuoteToolAreaProps = {
  keywordInput: string
  isExporting: boolean
  isManaging: boolean
  hasItems: boolean
  onKeywordInputChange: (value: string) => void
  onSearch: () => void
  onCreate: () => void
  onExport: () => void
  onToggleManage: () => void
}

export function QuoteToolArea({
  keywordInput,
  isExporting,
  isManaging,
  hasItems,
  onKeywordInputChange,
  onSearch,
  onCreate,
  onExport,
  onToggleManage,
}: QuoteToolAreaProps) {
  const upload = useImportQuoteXlsx()
  return (
    <motion.div
      className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      <motion.div className="relative min-w-0 flex-1 lg:max-w-md" variants={itemVariants}>
        <Input
          className="pr-4 pl-10"
          placeholder="搜一搜游戏名 / 台词 / 角色..."
          value={keywordInput}
          onChange={(event) => onKeywordInputChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              onSearch()
            }
          }}
        />
        <SearchIcon className="text-muted-foreground absolute top-1/2 left-3.5 size-4 -translate-y-1/2" />
      </motion.div>

      <motion.div className="flex flex-wrap items-center gap-2" variants={itemVariants}>
        <Button type="button" onClick={onCreate} variant="outline">
          <PlusIcon />
          新增摘录
        </Button>

        <Button
          type="button"
          variant="outline"
          aria-pressed={isManaging}
          disabled={!hasItems && !isManaging}
          onClick={onToggleManage}
          className={cn(
            isManaging &&
              'border-primary/60 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary',
          )}
        >
          {isManaging ? <CheckIcon /> : <SlidersHorizontalIcon />}
          {isManaging ? '完成' : '管理'}
        </Button>

        <input type="file" hidden ref={upload.input} accept=".xlsx" onChange={upload.selectFile} />
        <Button
          type="button"
          variant="outline"
          disabled={upload.isPending || isExporting}
          onClick={() => upload.input.current?.click()}
        >
          {upload.isPending ? <Loader2Icon className="animate-spin" /> : <UploadIcon />}导入 XLSX
        </Button>
        <Button
          type="button"
          onClick={onExport}
          variant="outline"
          disabled={isExporting || upload.isPending}
        >
          {isExporting ? <Loader2Icon className="animate-spin" /> : <FileSpreadsheetIcon />}
          {'导出 XLSX'}
        </Button>
      </motion.div>
    </motion.div>
  )
}
