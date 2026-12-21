'use client'

import { OstAlbumHero } from '../components/ost-album-hero'
import { OstLocalAudioDialog } from '../components/ost-local-audio-dialog'
import { OstTrackPickerDialog } from '../components/ost-track-picker-dialog'
import { SongDeleteDialog } from '../components/song-delete-dialog'
import { SongFormDialog } from '../components/song-form-dialog'
import { SongLyricDialog } from '../components/song-lyric-dialog'
import { SongManageContent } from '../components/song-manage-content'
import { SongSearchToolbar } from '../components/song-search-toolbar'
import { useSongManage } from '../hooks/use-song-manage'
import { useSongPlayer } from '../hooks/use-song-player'
import { SkeletonTransition } from '@/components/ui/skeleton-transition'

export function OstDetailView({ ostId }: { ostId: number }) {
  const manage = useSongManage(ostId)
  const player = useSongPlayer(manage.filteredItems, manage.ostItem ?? undefined)

  return (
    <div className="manage-content max-h-[100cqh] w-full space-y-5 overflow-x-hidden overflow-y-scroll p-4 pt-3 pb-40 sm:p-5 sm:pt-4 sm:pb-40">
      <OstAlbumHero
        ostId={ostId}
        ostItem={manage.ostItem}
        isLoading={manage.isAlbumLoading}
        songCount={manage.filteredItems.length}
        isPlaying={player.isPlaying && manage.filteredItems.some((item) => item.id === player.id)}
        onPlayAll={() => {
          const first = manage.filteredItems[0]
          if (first) void player.playSong(first)
        }}
      />

      <div className="space-y-5">
        <SongSearchToolbar
          keywordInput={manage.keywordInput}
          onKeywordInputChange={manage.setKeywordInput}
          onSearch={() => {}}
          onReset={() => manage.setKeywordInput('')}
          onCreate={manage.openCreateDialog}
          onImportFromOst={() => manage.setTrackPickerOpen(true)}
          onUploadLocal={() => manage.setLocalUploadOpen(true)}
        />

        <SkeletonTransition loading={manage.isLoading} hasEntrance>
          <SongManageContent
            items={manage.filteredItems}
            isLoading={manage.isLoading}
            isRefetching={manage.isRefetching}
            playingSongId={player.id}
            isPlaying={player.isPlaying}
            isBuffering={player.isBuffering}
            onPlay={(item) => void player.playSong(item)}
            onEdit={manage.openEditDialog}
            onDelete={manage.setPendingDelete}
            onPreviewLyric={manage.setLyricPreviewItem}
          />
        </SkeletonTransition>
      </div>

      <SongFormDialog
        open={manage.dialogOpen}
        editingItem={manage.editingItem}
        isSubmitting={manage.isSubmitting}
        onOpenChange={manage.handleDialogOpenChange}
        onSubmit={manage.handleSubmit}
      />

      <OstTrackPickerDialog
        open={manage.trackPickerOpen}
        excludeOstId={ostId}
        isSubmitting={manage.isSubmitting}
        onOpenChange={manage.setTrackPickerOpen}
        onConfirm={manage.handleAddSongsBatch}
      />

      <OstLocalAudioDialog
        open={manage.localUploadOpen}
        isSubmitting={manage.isSubmitting}
        onOpenChange={manage.setLocalUploadOpen}
        onUploaded={manage.handleAddSongsBatch}
      />

      <SongDeleteDialog
        item={manage.pendingDelete}
        isSubmitting={manage.isSubmitting}
        onOpenChange={(open) => {
          if (!open) {
            manage.setPendingDelete(null)
          }
        }}
        onConfirm={manage.handleDelete}
      />

      <SongLyricDialog
        item={manage.lyricPreviewItem}
        onOpenChange={(open) => {
          if (!open) {
            manage.setLyricPreviewItem(null)
          }
        }}
      />
    </div>
  )
}
