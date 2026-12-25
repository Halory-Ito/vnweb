'use client'

import { FileAudioIcon, Loader2Icon, SaveIcon, XIcon } from 'lucide-react'

import { useSongForm, type SongFormValues } from '../hooks/use-song-form'
import { SongAudioField } from './song-audio-field'
import { SongLyricsField } from './song-lyrics-field'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'

import type { OstSongItem } from '@/types'

type SongFormDialogProps = {
  open: boolean
  editingItem: OstSongItem | null
  isSubmitting: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (values: SongFormValues) => Promise<void>
}

export function SongFormDialog({
  open,
  editingItem,
  isSubmitting,
  onOpenChange,
  onSubmit,
}: SongFormDialogProps) {
  const isEditing = !!editingItem
  const { form, isUploadingAudio, handleAudioFileSelected, handleLyricFileSelected } = useSongForm(
    open,
    editingItem,
  )
  const isBusy = isSubmitting || isUploadingAudio

  return (
    <Dialog open={open} onOpenChange={(next) => !isBusy && onOpenChange(next)}>
      <DialogContent
        className="flex max-h-[85dvh] flex-col gap-0 overflow-hidden p-0 **:data-[slot=dialog-close]:top-5 **:data-[slot=dialog-close]:right-5 sm:max-w-[600px] sm:**:data-[slot=dialog-close]:top-6 sm:**:data-[slot=dialog-close]:right-6"
        aria-describedby={undefined}
      >
        <DialogHeader className="px-5 pt-5 pr-12 text-left sm:px-6 sm:pt-6 sm:pr-14">
          <DialogTitle className="flex items-center gap-2">
            <div className="bg-primary/10 text-primary flex size-8 items-center justify-center rounded-lg">
              <FileAudioIcon className="size-4" />
            </div>
            {isEditing ? '编辑歌曲' : '添加歌曲'}
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex min-h-0 flex-1 flex-col overflow-hidden"
          >
            <div className="flex min-h-0 flex-col gap-4 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      歌曲名称 <span className="text-destructive">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="输入歌曲名称，例如：Track 01"
                        disabled={isBusy}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="url"
                render={({ field }) => (
                  <SongAudioField
                    field={field}
                    disabled={isBusy}
                    isUploading={isUploadingAudio}
                    onSelectFile={handleAudioFileSelected}
                  />
                )}
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="mediaType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>格式 / 扩展名</FormLabel>
                      <FormControl>
                        <Input placeholder="例如：mp3, flac, ogg" disabled={isBusy} {...field} />
                      </FormControl>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="lyricsPath"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>歌词文件路径</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="例如：/assets/ost/song.lrc"
                          disabled={isBusy}
                          {...field}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="lyricsText"
                render={({ field }) => (
                  <SongLyricsField
                    field={field}
                    disabled={isBusy}
                    onSelectFile={handleLyricFileSelected}
                  />
                )}
              />
            </div>

            <DialogFooter className="flex-row justify-end gap-2 px-5 pt-1 pb-5 sm:px-6 sm:pb-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isBusy}
              >
                <XIcon className="size-4" />
                取消
              </Button>
              <Button type="submit" disabled={isBusy}>
                {isSubmitting ? (
                  <Loader2Icon className="size-4 animate-spin" />
                ) : (
                  <SaveIcon className="size-4" />
                )}
                {isEditing ? '保存修改' : '确认添加'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
