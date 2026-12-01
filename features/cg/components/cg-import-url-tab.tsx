'use client'

import { Loader2Icon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

import type { CgImportController } from '@/features/cg/hooks/use-cg-import'

export function CgImportUrlTab({ imp }: { imp: CgImportController }) {
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="cg-import-urls">图片链接列表</Label>
        <Textarea
          id="cg-import-urls"
          rows={6}
          disabled={imp.isBusy}
          value={imp.urlText}
          onChange={(event) => imp.setUrlText(event.target.value)}
          placeholder="每行输入一条图片链接（支持 https://、http:// 或 /assets/...）"
        />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="cg-url-name">名称前缀</Label>
          <Input
            id="cg-url-name"
            disabled={imp.isBusy}
            value={imp.urlName}
            onChange={(event) => imp.setUrlName(event.target.value)}
            placeholder="可选，留空自动命名"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="cg-url-source">来源</Label>
          <Input
            id="cg-url-source"
            disabled={imp.isBusy}
            value={imp.urlSource}
            onChange={(event) => imp.setUrlSource(event.target.value)}
            placeholder="例如：官网 / VNDB"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
        <label className="flex cursor-pointer items-center gap-2 text-sm select-none">
          <Checkbox
            checked={imp.urlSaveToLocal}
            disabled={imp.isBusy}
            onCheckedChange={(checked) => imp.setUrlSaveToLocal(checked === true)}
          />
          <span>保存到本地</span>
        </label>
        <div className="ml-auto flex items-center gap-2">
          <Button type="button" variant="outline" disabled={imp.isBusy} onClick={imp.handleClose}>
            取消
          </Button>
          <Button
            type="button"
            disabled={imp.isBusy || !imp.hasGame || imp.parsedUrlCount === 0}
            onClick={() => void imp.submitUrls()}
          >
            {imp.isImportingUrls ? (
              <>
                <Loader2Icon className="animate-spin" />
                添加中...
              </>
            ) : (
              `添加 CG (${imp.parsedUrlCount})`
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
