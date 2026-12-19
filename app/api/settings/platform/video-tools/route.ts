import { isPlatformEnabledOnServer } from '@/lib/server/platform-visibility'
import { parseVideoLink, probeVideo, videoSummary } from '@/lib/server/video-probe'
import {
  installVideoTools,
  uninstallVideoTools,
  videoToolsStatus,
  VideoToolsBusy,
  withVideoProbe,
} from '@/lib/server/video-tools'

export async function GET() {
  return Response.json(await videoToolsStatus())
}

function error(message: string, status = 400) {
  return Response.json({ error: message }, { status })
}

export async function POST(request: Request) {
  if (!request.headers.get('content-type')?.startsWith('application/json'))
    return error('请求格式错误')
  const body = await request.json().catch(() => null)
  if (body?.action === 'uninstall') {
    try {
      return Response.json(await uninstallVideoTools())
    } catch (cause) {
      if (cause instanceof VideoToolsBusy) return error('工具正在使用，请稍后重试', 409)
      return error('卸载失败，请检查文件是否被占用后重试', 500)
    }
  }
  if (body?.action === 'install') {
    if (!['github', 'mirror', 'custom'].includes(body.source)) return error('下载源无效')
    if (
      !(await isPlatformEnabledOnServer('bilibili', 'video-service')) &&
      !(await isPlatformEnabledOnServer('youtube', 'video-service'))
    )
      return error('请先开启视频解析', 403)
    try {
      return Response.json(await installVideoTools(body.source))
    } catch (cause) {
      if (cause instanceof VideoToolsBusy) return error('工具正在使用，请稍后重试', 409)
      return error('安装失败，请检查网络、磁盘空间或切换下载源后重试', 502)
    }
  }
  if (body?.action !== 'probe') return error('操作无效')
  const video = parseVideoLink(body.url)
  if (!video) return error('请输入 Bilibili 视频页或 YouTube 视频链接')
  if (!(await isPlatformEnabledOnServer(video.platform, 'video-service')))
    return error('请先开启对应平台的视频解析', 403)
  const status = await videoToolsStatus()
  if (!status.supported || !status.versions) return error('请先安装解析工具', 409)
  try {
    const result = (await withVideoProbe(() => probeVideo(video.url, request.signal))) as Record<
      string,
      unknown
    >
    return Response.json(body.summary === true ? videoSummary(result) : { result }, {
      headers: { 'Cache-Control': 'no-store' },
    })
  } catch (cause) {
    if (cause instanceof VideoToolsBusy) return error('工具正在安装或卸载', 409)
    return error('解析失败，请检查网络和视频访问权限', 502)
  }
}
