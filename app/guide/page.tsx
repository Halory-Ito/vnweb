'use client'

import { useState } from 'react'

import { GuideCardList, GuideToolArea, useGuideSelection } from '@/features/guide'

export default function GuidePage() {
  const [keyword, setKeyword] = useState('')
  const selection = useGuideSelection()

  return (
    <div className="manage-content max-h-[100cqh] w-full space-y-4 overflow-y-scroll p-4 pt-3 sm:pt-4">
      <GuideToolArea
        keyword={keyword}
        isExporting={selection.isExporting}
        onKeywordChange={setKeyword}
        onExport={(target) => void selection.exportGuides(target, keyword)}
      />
      <GuideCardList keyword={keyword} selection={selection} />
    </div>
  )
}
