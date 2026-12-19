'use client'

import dayjs from 'dayjs'
import { SparklesIcon, UserIcon } from 'lucide-react'
import { memo, type CSSProperties, type KeyboardEvent } from 'react'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { QuoteNoteActions } from '@/features/quote/components/quote-note-actions'
import { QuoteNoteContextMenu } from '@/features/quote/components/quote-note-context-menu'
import { getQuoteNoteTheme } from '@/features/quote/lib/quote-note-theme'
import { cn } from '@/lib/utils'

import type { QuoteManageItem } from '@/types'

type QuoteNoteCardProps = {
  item: QuoteManageItem
  isManaging: boolean
  onEdit: (item: QuoteManageItem) => void
  onDelete: (item: QuoteManageItem) => void
}

export const QuoteNoteCard = memo(function QuoteNoteCard({
  item,
  isManaging,
  onEdit,
  onDelete,
}: QuoteNoteCardProps) {
  const theme = getQuoteNoteTheme(item.id)
  const gameTitle = item.gameNameCn || item.gameName
  const createdDate = item.createdAt ? dayjs(item.createdAt).format('YYYY/MM/DD') : ''

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(item.content)
      toast.success('已复制台词')
    } catch {
      toast.error('复制失败')
    }
  }

  const handlePrimaryAction = () => {
    if (isManaging) {
      onEdit(item)
      return
    }
    void handleCopy()
  }

  const handleCardClick = () => {
    if (window.getSelection()?.toString().trim()) {
      return
    }
    handlePrimaryAction()
  }

  const handleCardKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault()
      handlePrimaryAction()
    }
  }

  return (
    <QuoteNoteContextMenu
      onCopy={() => void handleCopy()}
      onEdit={() => onEdit(item)}
      onDelete={() => onDelete(item)}
    >
      <article
        tabIndex={0}
        aria-label={isManaging ? '点击编辑摘录' : '点击复制台词'}
        onClick={handleCardClick}
        onKeyDown={handleCardKeyDown}
        style={{ '--quote-note-color': theme.color } as CSSProperties}
        className={cn(
          'group focus-visible:ring-ring relative cursor-pointer rounded-2xl border-2 px-5 pt-7 pb-4 outline-none will-change-transform focus-visible:ring-2',
          'transition-[translate,rotate,scale,border-color,box-shadow,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none',
          'hover:z-10 hover:-translate-y-1.5 hover:scale-[1.012] hover:rotate-0 hover:shadow-lg motion-reduce:hover:translate-y-0 motion-reduce:hover:scale-100',
          'border-(--quote-note-color)/40 bg-(--quote-note-color)/15 hover:border-(--quote-note-color)/70 dark:bg-(--quote-note-color)/20',
          isManaging && 'border-(--quote-note-color)/65',
          theme.tilt,
        )}
      >
        {/* 顶部和纸胶带装饰 */}
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute -top-2.5 left-1/2 h-5 w-16 -translate-x-1/2 -rotate-2 rounded-xs border',
            'transition-[translate,rotate] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-0.5 group-hover:rotate-0 motion-reduce:transition-none',
            'border-(--quote-note-color)/40 bg-(--quote-note-color)/35',
          )}
        />

        {/* 背景角落大引号水印 */}
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute top-2 left-3.5 text-5xl leading-none select-none',
            'text-(--quote-note-color)/35',
          )}
        >
          “
        </span>

        {/* 管理模式常驻操作胶囊 */}
        {isManaging ? (
          <QuoteNoteActions onEdit={() => onEdit(item)} onDelete={() => onDelete(item)} />
        ) : null}

        {/* 台词正文 */}
        <p className="relative z-1 mt-1 text-sm leading-relaxed break-words whitespace-pre-wrap">
          {item.content}
        </p>

        {/* 台词背景/备注 */}
        {item.context ? (
          <p className="text-muted-foreground mt-3 border-t border-dashed pt-2.5 text-xs leading-relaxed">
            {item.context}
          </p>
        ) : null}

        {/* 底部：迷你 Galgame 铭牌 */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex min-w-0 items-center gap-2">
            {item.characterImage ? (
              <img
                src={item.characterImage}
                alt={item.characterName || '角色头像'}
                loading="lazy"
                decoding="async"
                className="size-6 shrink-0 rounded-full border object-cover"
              />
            ) : (
              <div className="bg-muted text-muted-foreground flex size-6 shrink-0 items-center justify-center rounded-full border">
                <UserIcon className="size-3.5" />
              </div>
            )}
            <span className="truncate text-xs font-medium">
              {item.characterName || '未关联角色'}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {gameTitle ? (
              <Badge
                variant="outline"
                className="max-w-[140px] truncate rounded-full border-(--quote-note-color)/40 px-2 py-0 text-[11px]"
                title={gameTitle}
              >
                {gameTitle}
              </Badge>
            ) : null}
            <SparklesIcon className="text-muted-foreground/50 size-3 shrink-0" />
          </div>
        </div>

        {createdDate ? (
          <div className="text-muted-foreground/70 mt-1.5 text-right text-[10px]">
            {createdDate}
          </div>
        ) : null}
      </article>
    </QuoteNoteContextMenu>
  )
})
