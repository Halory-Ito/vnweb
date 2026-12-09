'use client'

import { Loader2Icon } from 'lucide-react'

import { CgImportSearchGrid } from './cg-import-search-grid'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { getGameImageSourceOption, isGameImageSource } from '@/lib/game-image-sources'

import type { CgImportController } from '@/features/cg/hooks/use-cg-import'

export function CgImportSearchTab({ imp }: { imp: CgImportController }) {
  const { imageSearch, selectedUrls, isBusy, hasGame } = imp
  const sourceOption = imageSearch.source ? getGameImageSourceOption(imageSearch.source) : null
  const hasSources = imageSearch.availableSources.length > 0
  const allSelected =
    imageSearch.images.length > 0 &&
    imageSearch.images.every((item) => selectedUrls.includes(item.url))
  const matchText = imageSearch.matchedGameName
    ? `当前匹配：${imageSearch.matchedGameName}`
    : '尚未匹配结果'

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
        <Select
          value={imageSearch.source || undefined}
          disabled={!hasSources || isBusy}
          onValueChange={(value) => {
            if (isGameImageSource(value)) imp.handleSearchSourceChange(value)
          }}
        >
          <SelectTrigger className="w-full shrink-0 sm:w-40">
            <SelectValue placeholder={hasSources ? '选择数据源' : '未开启图源'} />
          </SelectTrigger>
          <SelectContent>
            {imageSearch.availableSources.map((option) => (
              <SelectItem key={option.id} value={option.id}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Input
          className="min-w-0 flex-1"
          value={imageSearch.keyword}
          disabled={!hasSources || isBusy}
          onChange={(event) => imageSearch.setKeyword(event.target.value)}
          placeholder={sourceOption?.placeholder ?? '请先在「设置 → 平台」开启游戏背景数据源'}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              void imp.handleSearchExecute()
            }
          }}
        />

        <Button
          type="button"
          variant="outline"
          className="w-full shrink-0 sm:w-auto"
          disabled={imageSearch.isSearching || isBusy || !hasSources}
          onClick={() => void imp.handleSearchExecute()}
        >
          {imageSearch.isSearching ? '搜索中...' : '搜索'}
        </Button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-muted-foreground">{matchText}</span>
          {sourceOption?.supportsNsfwFilter ? (
            <label className="flex cursor-pointer items-center gap-1.5 select-none">
              <Checkbox
                checked={imageSearch.includeNsfw}
                disabled={isBusy}
                onCheckedChange={(checked) => imp.handleSearchNsfwChange(Boolean(checked))}
              />
              <span>包含 NSFW</span>
            </label>
          ) : null}
        </div>
        {imageSearch.images.length > 0 ? (
          <Button
            type="button"
            variant="outline"
            size="xs"
            disabled={isBusy}
            onClick={imp.selectAllSearchImages}
          >
            {allSelected ? '取消本页全选' : `全选本页 (${imageSearch.images.length})`}
          </Button>
        ) : null}
      </div>

      <CgImportSearchGrid
        images={imageSearch.images}
        pagination={imageSearch.pagination}
        isSearching={imageSearch.isSearching}
        isBusy={isBusy}
        selectedUrls={selectedUrls}
        onToggleImage={imp.toggleSelectedImage}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
        <label className="flex cursor-pointer items-center gap-2 text-sm select-none">
          <Checkbox
            checked={imp.searchSaveToLocal}
            disabled={isBusy}
            onCheckedChange={(checked) => imp.setSearchSaveToLocal(checked === true)}
          />
          <span>保存到本地</span>
        </label>
        <div className="ml-auto flex items-center gap-2">
          <Button type="button" variant="outline" disabled={isBusy} onClick={imp.handleClose}>
            取消
          </Button>
          <Button
            type="button"
            disabled={isBusy || !hasGame || selectedUrls.length === 0}
            onClick={() => void imp.submitSearch()}
          >
            {imp.isImportingSearch ? (
              <>
                <Loader2Icon className="animate-spin" />
                导入中...
              </>
            ) : (
              `导入选中 (${selectedUrls.length})`
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
