'use client'

import { FolderOpenIcon, Loader2Icon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

import type { CgImportController } from '@/features/cg/hooks/use-cg-import'

export function CgImportDirectoryTab({ imp }: { imp: CgImportController }) {
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="cg-import-directory">本地图片目录</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id="cg-import-directory"
            className="min-w-0 flex-1"
            disabled={imp.isBusy}
            value={imp.directory}
            onChange={(event) => imp.setDirectory(event.target.value)}
            placeholder="例如：D:\Games\WhiteAlbum2\CG"
          />
          <Button
            type="button"
            variant="outline"
            disabled={imp.isBusy}
            onClick={() => void imp.handlePickDirectory()}
            className="shrink-0"
          >
            <FolderOpenIcon />
            选择目录
          </Button>
        </div>
      </div>

      <label className="flex cursor-pointer items-center gap-2 text-sm select-none">
        <Checkbox
          checked={imp.recursive}
          disabled={imp.isBusy}
          onCheckedChange={(checked) => imp.setRecursive(checked === true)}
        />
        <span>包含子目录</span>
      </label>

      <div className="flex items-center justify-end gap-2 border-t pt-3">
        <Button type="button" variant="outline" disabled={imp.isBusy} onClick={imp.handleClose}>
          取消
        </Button>
        <Button
          type="button"
          disabled={imp.isBusy || !imp.hasGame || !imp.directory.trim()}
          onClick={() => void imp.submitDirectory()}
        >
          {imp.isImportingDir ? (
            <>
              <Loader2Icon className="animate-spin" />
              导入中...
            </>
          ) : (
            '开始导入'
          )}
        </Button>
      </div>
    </div>
  )
}
