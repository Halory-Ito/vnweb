import { Video } from 'lucide-react'

import { useVideoTools } from '../hooks/use-video-tools'
import { YOUTUBE_CONFIG_FIELDS } from '../lib/platform-config-fields'
import { PlatformConfigFields } from './platform-config-fields'
import { PlatformCredentialLink } from './platform-credential-link'
import { VideoProbeDialog } from './video-probe-dialog'
import { VideoProbeProgress } from './video-probe-progress'
import { VideoToolsUninstall } from './video-tools-uninstall'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { BusyLabel } from '@/components/ui/loading'
import { Progress } from '@/components/ui/progress'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'

export function VideoPlatformSection({
  bilibili,
  youtube,
  config,
}: {
  config?: Record<'bilibili' | 'youtube', { cookie: string }>
  bilibili: boolean
  youtube: boolean
}) {
  const {
    status,
    source,
    setSource,
    install,
    url,
    setUrl,
    probe,
    message,
    uninstall,
    removing,
    progress,
    percent,
  } = useVideoTools()
  const names = [bilibili && 'Bilibili', youtube && 'YouTube'].filter(Boolean).join(' / ')
  if (!names && !status.data?.hasFiles && !progress && !install.isPending && !removing) return null
  return (
    <section
      aria-label="视频解析"
      className="dark:border-input dark:bg-input/20 space-y-4 rounded-xl border p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-center gap-2.5">
        <Video className="size-5" />
        <h2 className="text-base font-semibold">视频解析</h2>
        <PlatformCredentialLink
          usageLabel="视频解析支持哪些平台，使用哪些工具？"
          usage="支持 Bilibili 和 YouTube。yt-dlp 用于解析视频链接，获取标题、时长和可用清晰度等信息。配套安装的 FFmpeg 和 FFprobe 分别用于处理音视频和读取媒体信息。"
        />
        {status.data?.hasFiles && !progress && (
          <VideoToolsUninstall
            disabled={probe.isPending || install.isPending}
            removing={!!removing}
            onConfirm={() => uninstall.mutate()}
          />
        )}
      </div>
      {bilibili && (
        <PlatformConfigFields
          platform="bilibili"
          fields={[
            {
              key: 'cookie',
              label: 'Bilibili Cookie',
              credentialLink: {
                usageLabel: '为什么需要 Bilibili Cookie？',
                usage:
                  '可选。留空时以游客身份解析。部分视频或更高清晰度需要登录，填写 Cookie 后可使用你的 Bilibili 账号已有的观看权限。请勿将 Cookie 分享给他人。',
              },
              type: 'password',
              placeholder: 'SESSDATA=…',
            },
          ]}
          values={config?.bilibili}
          isLoading={!config}
        />
      )}
      {youtube && (
        <PlatformConfigFields
          platform="youtube"
          fields={YOUTUBE_CONFIG_FIELDS}
          values={config?.youtube}
          isLoading={!config}
        />
      )}
      {status.isLoadingError ? (
        <Button variant="outline" onClick={() => void status.refetch()}>
          重试检测
        </Button>
      ) : !status.data ? (
        <Spinner className="mx-auto my-3 size-5" aria-label="检测中" />
      ) : !status.data.supported ? (
        <p>目前仅支持 Windows x64</p>
      ) : progress || (install.isPending && !status.data.versions) ? (
        <div className="space-y-2">
          <div className="flex flex-wrap justify-between gap-2 text-sm">
            <span>{progress?.stage ?? '准备下载'}</span>
            <span>
              {progress &&
                `${(progress.downloaded / 1e6).toFixed(1)} / ${(progress.total / 1e6).toFixed(1)} MB · `}
              {percent}%
            </span>
          </div>
          <Progress aria-label="解析工具下载进度" aria-valuenow={percent} value={percent} />
        </div>
      ) : !names || removing ? null : !status.data.versions ? (
        <div className="flex flex-col gap-2 sm:flex-row">
          <Select
            value={source}
            onValueChange={(value) => {
              setSource(value)
              install.reset()
              uninstall.reset()
            }}
          >
            <SelectTrigger aria-label="下载源" className="h-9 w-full sm:w-64">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="mirror">镜像 · gh-proxy.com</SelectItem>
              <SelectItem value="github">GitHub 直连</SelectItem>
              {status.data.customMirror && <SelectItem value="custom">自定义镜像</SelectItem>}
            </SelectContent>
          </Select>
          <Button
            type="button"
            variant="outline"
            className="h-9"
            onClick={() => {
              uninstall.reset()
              install.mutate(source)
            }}
          >
            下载安装（约 143 MB）
          </Button>
        </div>
      ) : (
        <form
          className="flex flex-col gap-2 sm:flex-row"
          onSubmit={(event) => {
            event.preventDefault()
            if (url.trim() && !probe.isPending) {
              uninstall.reset()
              probe.mutate(url.trim())
            }
          }}
        >
          <Input
            type="url"
            required
            aria-label="视频链接"
            className="h-9 min-w-0"
            placeholder={names + ' 视频链接'}
            value={url}
            disabled={probe.isPending}
            onChange={(event) => {
              setUrl(event.target.value)
              probe.reset()
            }}
          />
          <Button
            type="submit"
            variant="outline"
            className="h-9"
            disabled={!url.trim() || probe.isPending}
          >
            <BusyLabel busy={probe.isPending}>测试解析</BusyLabel>
          </Button>
        </form>
      )}
      {probe.isPending && <VideoProbeProgress started={probe.submittedAt} />}
      {message && (
        <p role="alert" className="text-destructive text-sm">
          {message}
        </p>
      )}
      {names && status.data?.versions && probe.data && (
        <VideoProbeDialog result={probe.data.data.result} onClose={probe.reset} />
      )}
    </section>
  )
}
