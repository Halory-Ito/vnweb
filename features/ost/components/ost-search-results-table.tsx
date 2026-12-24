import { ImageIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'

import type { UnifiedSearchResult } from '../types'

export function OstSearchResultsTable({
  isPlaylist,
  items,
  isFetching,
  isError,
  emptyText,
  isSelected,
  onToggle,
  onRetry,
}: {
  isPlaylist: boolean
  items: UnifiedSearchResult[]
  isFetching: boolean
  isError: boolean
  emptyText: string
  isSelected: (album: UnifiedSearchResult) => boolean
  onToggle: (album: UnifiedSearchResult, checked: boolean) => void
  onRetry: () => void
}) {
  return (
    <Table className="table-fixed">
      <TableHeader>
        <TableRow>
          <TableHead className="w-12">选择</TableHead>
          <TableHead className="w-14 sm:w-16">封面</TableHead>
          <TableHead>{isPlaylist ? '歌单名称' : '专辑名称'}</TableHead>
          <TableHead className="w-1/4 sm:w-1/3">{isPlaylist ? '创建者' : '艺术家'}</TableHead>
          <TableHead className="w-16 text-right">曲目数</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody className={cn(isFetching && 'opacity-60 transition-opacity')}>
        {isError ? (
          <TableRow>
            <TableCell colSpan={5} className="py-8 text-center">
              <div className="flex flex-col items-center gap-3">
                <span className="text-muted-foreground text-sm">
                  {isPlaylist ? '加载歌单列表失败' : '加载搜索结果失败'}
                </span>
                <Button type="button" variant="outline" size="sm" onClick={onRetry}>
                  重试
                </Button>
              </div>
            </TableCell>
          </TableRow>
        ) : items.length === 0 ? (
          <TableRow>
            <TableCell colSpan={5} className="text-muted-foreground py-8 text-center text-sm">
              {emptyText}
            </TableCell>
          </TableRow>
        ) : (
          items.map((album) => (
            <TableRow className="enter-dialog" key={`${album.source}-${album.id}`}>
              <TableCell>
                <Checkbox
                  aria-label={`选择 ${album.name}`}
                  checked={isSelected(album)}
                  onCheckedChange={(checked) => onToggle(album, checked === true)}
                />
              </TableCell>
              <TableCell>
                {album.cover ? (
                  <img
                    src={album.cover}
                    alt={album.name}
                    className="size-10 rounded-md border object-cover sm:size-12"
                  />
                ) : (
                  <ImageIcon className="text-muted-foreground size-5" />
                )}
              </TableCell>
              <TableCell>
                <div className="truncate" title={album.name}>
                  {album.name}
                </div>
              </TableCell>
              <TableCell>
                <div className="truncate" title={album.artist}>
                  {album.artist || '-'}
                </div>
              </TableCell>
              <TableCell className="text-right">{album.songCount ?? '-'}</TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  )
}
