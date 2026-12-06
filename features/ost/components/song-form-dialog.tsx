'use client'

import { FileAudioIcon, FileTextIcon, Loader2Icon, SaveIcon, XIcon } from 'lucide-react'
import { useRef } from 'react'

import { useSongForm, type SongFormValues } from '../hooks/use-song-form'
import { SongAudioField } from './song-audio-field'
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
import { Textarea } from '@/components/ui/textarea'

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
  const lyricInputRef = useRef<HTMLInputElement>(null)
  const { form, isUploadingAudio, handleAudioFileSelected, handleLyricFileSelected } = useSongForm(
    open,
    editingItem,
  )
  const isBusy = isSubmitting || isUploadingAudio

  return (
    <Dialog open={open} onOpenChange={(next) => !isBusy && onOpenChange(next)}>
      <DialogContent
        className="flex max-h-[85dvh] flex-col overflow-hidden sm:max-w-[600px]"
        aria-describedby={undefined}
      >
        <DialogHeader>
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
            className="flex min-h-0 flex-1 flex-col gap-5 overflow-hidden"
          >
            <div className="-mx-1 min-h-0 space-y-4 overflow-y-auto p-1">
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
                  <FormItem>
                    <div className="flex items-center justify-between gap-2">
                      <FormLabel>歌词文本</FormLabel>
                      <input
                        ref={lyricInputRef}
                        type="file"
                        accept=".lrc,.txt,text/plain"
                        className="hidden"
                        onChange={(event) => {
                          const file = event.target.files?.[0]
                          event.target.value = ''
                          void handleLyricFileSelected(file)
                        }}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        disabled={isBusy}
                        onClick={() => lyricInputRef.current?.click()}
                      >
                        <FileTextIcon className="size-3.5" />
                        导入 .lrc
                      </Button>
                    </div>
                    <FormControl>
                      <Textarea
                        className="min-h-24 resize-y"
                        placeholder="粘贴 LRC 或纯文本歌词（可选）"
                        disabled={isBusy}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <DialogFooter className="flex-row justify-end gap-2">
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
                {isSubmitting ? '保存中...' : isEditing ? '保存修改' : '确认添加'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
