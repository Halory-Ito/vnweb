'use client'

import { Loader2Icon } from 'lucide-react'

import { useOstForm, type OstCreateTab, type OstFormDialogProps } from '../hooks/use-ost-form'
import { OstAlbumFields } from './ost-album-fields'
import { OstCustomForm } from './ost-custom-form'
import { OstGameSelect } from './ost-game-select'
import { OstSearchResultsDialog } from './ost-search-results-dialog'
import { OstSourceSearch } from './ost-source-search'
import { OstTrackPickerDialog } from './ost-track-picker-dialog'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { BusyLabel } from '@/components/ui/loading'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

export function OstFormDialog(props: OstFormDialogProps) {
  const { open, editingItem, isSubmitting, onOpenChange } = props
  const state = useOstForm(props)
  const { form, setForm, gameCards, albums, customTracks } = state
  const isLocked = isSubmitting || state.isBusy

  return (
    <Dialog open={open} onOpenChange={(next) => !isLocked && onOpenChange(next)}>
      <DialogContent
        className="flex max-h-[85dvh] flex-col gap-5 overflow-hidden p-4 sm:max-w-xl sm:p-6"
        aria-describedby={undefined}
      >
        <DialogHeader className="pr-8 text-left">
          <DialogTitle>{editingItem ? '编辑 OST' : '添加 OST'}</DialogTitle>
        </DialogHeader>

        <div className="-mx-1 min-h-0 space-y-4 overflow-y-auto p-1">
          {!editingItem ? (
            <Tabs
              value={state.createTab}
              onValueChange={(value) => state.setCreateTab(value as OstCreateTab)}
              className="space-y-4"
            >
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="online" disabled={isLocked}>
                  在线导入
                </TabsTrigger>
                <TabsTrigger value="custom" disabled={isLocked}>
                  自定义 OST
                </TabsTrigger>
              </TabsList>

              <OstGameSelect
                value={form.gameId}
                label="关联游戏（可选）"
                disabled={isLocked}
                gameCards={gameCards}
                onChange={(value) => setForm((prev) => ({ ...prev, gameId: value }))}
              />

              <TabsContent value="online" className="mt-0 space-y-4">
                <OstSourceSearch state={state} disabled={isSubmitting} />
                {state.isBusy && !customTracks.isUploadingAudio && (
                  <p className="text-muted-foreground flex items-center gap-2 text-sm">
                    <Loader2Icon className="size-4 animate-spin" />
                    <span className="sr-only">
                      {state.mode === 'playlist'
                        ? '正在读取歌单...'
                        : state.mode === 'collection'
                          ? '正在读取收藏专辑...'
                          : '正在读取专辑...'}
                    </span>
                  </p>
                )}
                {albums.length > 0 && (
                  <div className="flex flex-col gap-4 border-t pt-4">
                    <p className="text-sm font-medium">
                      {state.mode === 'playlist' ? '待添加歌单' : '待添加专辑'}（{albums.length}）
                    </p>
                    {albums.map((album, index) => (
                      <OstAlbumFields
                        key={index}
                        id={`ost-album-${index}`}
                        name={album.name}
                        cover={album.cover}
                        disabled={isSubmitting}
                        onChange={(patch) => state.updateAlbum(index, patch)}
                      />
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="custom" className="mt-0">
                <OstCustomForm
                  name={form.name}
                  cover={form.cover}
                  tracks={customTracks.tracks}
                  uploadProgress={customTracks.uploadProgress}
                  disabled={isLocked}
                  onAlbumChange={(patch) => setForm((prev) => ({ ...prev, ...patch }))}
                  onOpenTrackPicker={() => state.setTrackPickerOpen(true)}
                  onAddLocalFiles={(files) => void customTracks.addLocalFiles(files)}
                  onUpdateTrackName={customTracks.updateTrackName}
                  onMoveTrack={customTracks.moveTrack}
                  onRemoveTrack={customTracks.removeTrack}
                  onClearTracks={customTracks.resetTracks}
                />
              </TabsContent>
            </Tabs>
          ) : (
            <>
              <OstGameSelect
                value={form.gameId}
                label="关联游戏（可选）"
                disabled={isSubmitting}
                gameCards={gameCards}
                onChange={(value) => setForm((prev) => ({ ...prev, gameId: value }))}
              />
              <OstAlbumFields
                id="ost-edit"
                name={form.name}
                cover={form.cover}
                disabled={isSubmitting}
                onChange={(patch) => setForm((prev) => ({ ...prev, ...patch }))}
              />
            </>
          )}
        </div>

        <DialogFooter className="flex-row justify-end">
          <Button variant="outline" disabled={isLocked} onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button onClick={() => void state.submit()} disabled={!state.isValid || isLocked}>
            <BusyLabel busy={isLocked}>
              {state.createTab === 'online' && albums.length > 1
                ? `保存 ${albums.length} ${state.mode === 'playlist' ? '个歌单' : '张专辑'}`
                : '保存'}
            </BusyLabel>
          </Button>
        </DialogFooter>

        {state.showResults && state.searchSession && (
          <OstSearchResultsDialog
            key={state.searchSession.id}
            session={state.searchSession}
            open={state.showResults}
            onOpenChange={state.setShowResults}
            onSelect={state.selectAlbums}
          />
        )}

        <OstTrackPickerDialog
          open={state.trackPickerOpen}
          onOpenChange={state.setTrackPickerOpen}
          onConfirm={(tracks) => {
            customTracks.addPickedTracks(tracks)
            state.setTrackPickerOpen(false)
          }}
        />
      </DialogContent>
    </Dialog>
  )
}
