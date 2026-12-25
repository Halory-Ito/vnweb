'use client'

import { useReducedMotion, motion } from 'motion/react'

import ExportGuide from '@/features/guide/components/export-guide'
import GuideSearchField from '@/features/guide/components/guide-search-field'
import ImportGuide from '@/features/guide/components/import-guide'
import { containerVariants, itemVariants } from '@/features/guide/data/motion'

type GuideToolAreaProps = {
  keyword: string
  isExporting: boolean
  onKeywordChange: (keyword: string) => void
  onExport: (target: 'file' | 'clipboard') => void
}

export default function GuideToolArea({
  keyword,
  isExporting,
  onKeywordChange,
  onExport,
}: GuideToolAreaProps) {
  const reducedMotion = useReducedMotion()

  return (
    <div className="@container w-full">
      <motion.div
        className="flex items-center justify-between gap-2"
        variants={containerVariants}
        initial={reducedMotion ? false : 'hidden'}
        animate="visible"
      >
        <motion.div className="min-w-0" variants={itemVariants}>
          <GuideSearchField keyword={keyword} onKeywordChange={onKeywordChange} />
        </motion.div>

        <motion.div className="flex shrink-0 items-center gap-2" variants={itemVariants}>
          <ExportGuide isExporting={isExporting} onExport={onExport} />
          <ImportGuide />
        </motion.div>
      </motion.div>
    </div>
  )
}
