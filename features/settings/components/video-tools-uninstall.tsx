import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { BusyLabel } from '@/components/ui/loading'

export function VideoToolsUninstall({
  disabled,
  removing,
  onConfirm,
}: {
  disabled: boolean
  removing: boolean
  onConfirm: () => void
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className="ml-auto h-9"
          disabled={disabled || removing}
        >
          <BusyLabel busy={removing}>卸载</BusyLabel>
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>卸载视频解析工具？</AlertDialogTitle>
          <AlertDialogDescription>
            将删除 vnweb 安装的 yt-dlp、FFmpeg 和 FFprobe。Bilibili 和 YouTube
            均需重新安装工具才能解析视频。平台设置和本地视频会保留。
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>取消</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>确认卸载</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
