import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

import type { ManualImportState } from '../../hooks/use-manual-import'

export function ManualImportResults({
  searchResultDialogOpen,
  setSearchResultDialogOpen,
  clearSearchResultDialog,
  searchResults,
  handleSelectSearchItem,
  isSearching,
  searchPage,
  loadSearchResults,
  totalPages,
}: ManualImportState) {
  return (
    <Dialog
      open={searchResultDialogOpen}
      onOpenChange={(open) => {
        if (open) {
          setSearchResultDialogOpen(true)
          return
        }
        clearSearchResultDialog()
      }}
    >
      <DialogContent
        aria-describedby={undefined}
        className="flex max-h-[85vh] flex-col sm:max-w-2xl"
      >
        <DialogHeader>
          <DialogTitle>搜索结果</DialogTitle>
        </DialogHeader>

        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden">
          <div className="text-muted-foreground hidden grid-cols-[2fr_1fr_1fr_4.5rem] gap-2 px-2 text-sm sm:grid">
            <div className="text-left">游戏名</div>
            <div className="text-left">开发商</div>
            <div className="text-center">发行日期</div>
            <div className="text-center">操作</div>
          </div>

          <div className="min-h-0 flex-1 space-y-2 overflow-y-auto">
            {searchResults.length === 0 ? (
              <div className="text-muted-foreground rounded-md border p-4 text-sm">
                未找到匹配记录
              </div>
            ) : (
              searchResults.map((item) => (
                <div
                  key={item.id}
                  className="grid items-center gap-2 rounded-md border p-2 sm:grid-cols-[2fr_1fr_1fr_4.5rem]"
                >
                  <div className="truncate text-left text-sm font-medium">{item.name || '-'}</div>
                  <div className="text-muted-foreground truncate text-left text-xs sm:text-sm">
                    {item.developer || '-'}
                  </div>
                  <div className="text-muted-foreground truncate text-xs sm:text-center sm:text-sm">
                    {item.date || '-'}
                  </div>
                  <div className="text-center">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleSelectSearchItem(item)}
                    >
                      选择
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isSearching || searchPage <= 1}
              onClick={() => void loadSearchResults(searchPage - 1)}
            >
              上一页
            </Button>
            <div className="text-muted-foreground self-center text-sm">
              第 {searchPage} / {totalPages} 页
            </div>
            <Button
              type="button"
              variant="outline"
              disabled={isSearching || searchPage >= totalPages}
              onClick={() => void loadSearchResults(searchPage + 1)}
            >
              下一页
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  )
}
