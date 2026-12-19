import { isPlatformEnabledOnServer } from '@/lib/server/platform-visibility'
import { searchBilibili, searchYoutube } from '@/lib/server/pv-search'
import { searchSteamVideos } from '@/lib/server/pv-steam-search'
import { videoToolsStatus, withVideoProbe, VideoToolsBusy } from '@/lib/server/video-tools'

function error(message: string, status = 400) {
  return Response.json({ error: message }, { status })
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const platform = body?.platform
  const page = body?.page ?? 1
  if (!Number.isSafeInteger(page) || page < 1 || page > 100) return error('无效页码')
  const keyword = typeof body?.keyword === 'string' ? body.keyword.trim() : ''
  if (platform !== 'bilibili' && platform !== 'youtube' && platform !== 'steam')
    return error('不支持该搜索平台')
  if (!keyword || keyword.length > 120 || /\p{Cc}/u.test(keyword))
    return error('请输入有效的搜索关键词')
  try {
    if (!(await isPlatformEnabledOnServer(platform, 'video-service')))
      return error('请先在设置中启用该平台', 403)
    if (platform === 'youtube') {
      const status = await videoToolsStatus()
      if (!status.supported || !status.versions)
        return error('请先在设置 → 平台中安装视频解析工具', 409)
    }
    const result =
      platform === 'steam'
        ? await searchSteamVideos(keyword, page, request.signal)
        : platform === 'bilibili'
          ? await searchBilibili(keyword, page, request.signal)
          : await withVideoProbe(() => searchYoutube(keyword, page, request.signal))
    if (page === 100) result.nextPage = null
    return Response.json(result, { headers: { 'Cache-Control': 'no-store' } })
  } catch (e) {
    if (e instanceof VideoToolsBusy) return error('视频工具正在安装或卸载', 409)
    return error('视频搜索失败，请检查网络或稍后重试', 502)
  }
}
