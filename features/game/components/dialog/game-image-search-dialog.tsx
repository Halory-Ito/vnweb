'use client'

import { useImageFilters } from '../../hooks/use-image-filters'
import { GameImageSearchGrid } from './game-image-search-grid'
import { ImageFilterPopover } from './image-filter-popover'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { BusyLabel } from '@/components/ui/loading'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'

import type { InfiniteImagePagination } from '@/hooks/use-infinite-game-images'
import type {
  GameImageSource,
  GameImageSourceOption,
  GameImageType,
} from '@/lib/game-image-sources'
import type { GameSearchImageItem, GameImageFilters } from '@/types'

type GameImageSearchDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  targetLabel: string
  imageType: GameImageType
  sources: readonly GameImageSourceOption[]
  isLoadingSources: boolean
  hasSourceSettingsError: boolean
  source: GameImageSource | ''
  onSourceChange: (source: GameImageSource) => void
  keyword: string
  onKeywordChange: (keyword: string) => void
  includeNsfw: boolean
  onIncludeNsfwChange: (checked: boolean) => void
  isSearching: boolean
  matchedGameName: string
  images: GameSearchImageItem[]
  pagination: InfiniteImagePagination
  selectedUrl: string
  onSelectImage: (image: GameSearchImageItem) => void
  onSearch: (imageType: GameImageType, filters?: GameImageFilters) => void
  onConfirm: () => void
}

/** 游戏封面、背景、图标与徽标的多源检索弹窗。 */
export function GameImageSearchDialog({
  open,
  onOpenChange,
  targetLabel,
  imageType,
  sources,
  isLoadingSources,
  hasSourceSettingsError,
  source,
  onSourceChange,
  keyword,
  onKeywordChange,
  includeNsfw,
  onIncludeNsfwChange,
  isSearching,
  matchedGameName,
  images,
  pagination,
  selectedUrl,
  onSelectImage,
  onSearch,
  onConfirm,
}: GameImageSearchDialogProps) {
  const filters = useImageFilters(source, imageType)
  const sourceOption = sources.find((option) => option.id === source)
  const hasSources = sources.length > 0
  const sourcePlaceholder = isLoadingSources ? (
    <Spinner aria-label="读取数据源中" />
  ) : hasSourceSettingsError ? (
    '读取平台设置失败'
  ) : hasSources ? (
    '选择数据源'
  ) : (
    `未开启${targetLabel}数据源`
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[85vh] w-full flex-col gap-3 overflow-hidden p-4 sm:max-w-4xl sm:gap-4 sm:p-6">
        <DialogHeader className="shrink-0 text-left">
          <DialogTitle>搜索{targetLabel}</DialogTitle>
          <DialogDescription className="sr-only">
            选择数据源并输入关键词搜索游戏媒体图片
          </DialogDescription>
        </DialogHeader>

        <GameImageSearchGrid
          imageType={imageType}
          images={images}
          pagination={pagination}
          isSearching={isSearching}
          selectedUrl={selectedUrl}
          onSelectImage={onSelectImage}
        />

        <div className="shrink-0 space-y-3 border-t pt-3">
          <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
            <Select
              value={source}
              disabled={!hasSources}
              onValueChange={(value) => {
                const option = sources.find((item) => item.id === value)
                if (option) onSourceChange(option.id)
              }}
            >
              <SelectTrigger className="w-full shrink-0 sm:w-44">
                <SelectValue placeholder={sourcePlaceholder} />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {sources.map((option) => (
                    <SelectItem key={option.id} value={option.id}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>

            <Input
              className="min-w-0 flex-1"
              value={keyword}
              disabled={!hasSources}
              onChange={(event) => onKeywordChange(event.target.value)}
              placeholder={sourceOption?.placeholder}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  onSearch(imageType, filters.applied)
                }
              }}
            />

            {filters.fields.length > 0 && (
              <ImageFilterPopover
                filters={filters}
                disabled={isSearching}
                onApply={(value) => onSearch(imageType, value)}
              />
            )}
            <Button
              type="button"
              variant="outline"
              className="w-full shrink-0 sm:w-auto"
              onClick={() => onSearch(imageType, filters.applied)}
              disabled={isSearching || !hasSources}
            >
              <BusyLabel busy={isSearching}>搜索</BusyLabel>
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="text-muted-foreground">
                {matchedGameName ? `当前匹配：${matchedGameName}` : '尚未匹配结果'}
              </span>
              {sourceOption?.supportsNsfwFilter && (
                <label className="flex cursor-pointer items-center gap-2 select-none">
                  <Checkbox
                    checked={includeNsfw}
                    onCheckedChange={(checked) => onIncludeNsfwChange(Boolean(checked))}
                  />
                  <span>包含 NSFW</span>
                </label>
              )}
            </div>

            <div className="ml-auto flex items-center gap-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                取消
              </Button>
              <Button type="button" variant="outline" onClick={onConfirm} disabled={!selectedUrl}>
                确定
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
