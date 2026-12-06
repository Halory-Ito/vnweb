import { projectInfo, REPOSITORY } from '@/features/settings/lib/project-info'
import {
  getProjectUpdate,
  githubReleaseSchema,
  type ProjectUpdate,
} from '@/features/settings/lib/project-update'

const UPDATE_CACHE_TTL_MS = 2 * 60 * 1000

let cachedUpdate: { value: ProjectUpdate; expiresAt: number } | null = null

function setCachedUpdate(value: ProjectUpdate): ProjectUpdate {
  cachedUpdate = { value, expiresAt: Date.now() + UPDATE_CACHE_TTL_MS }
  return value
}

function getRateLimitMessage(response: Response): string {
  const resetHeader = response.headers.get('x-ratelimit-reset')
  const resetSeconds = resetHeader ? Number(resetHeader) : Number.NaN
  if (Number.isFinite(resetSeconds)) {
    const remainingMinutes = Math.ceil((resetSeconds * 1000 - Date.now()) / 60_000)
    if (remainingMinutes > 0 && remainingMinutes <= 60) {
      return `GitHub API 请求频率受限，请约 ${remainingMinutes} 分钟后再试`
    }
  }
  return 'GitHub API 请求频率受限，请稍后再试'
}

export async function GET() {
  if (cachedUpdate && cachedUpdate.expiresAt > Date.now()) {
    return Response.json(cachedUpdate.value)
  }

  try {
    const response = await fetch(`https://api.github.com/repos/${REPOSITORY}/releases/latest`, {
      cache: 'no-store',
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': `${projectInfo.name}/${projectInfo.version}`,
        'X-GitHub-Api-Version': '2022-11-28',
      },
      signal: AbortSignal.timeout(8000),
    })

    if (response.status === 404) {
      return Response.json(setCachedUpdate({ status: 'unpublished' }))
    }

    if (
      response.status === 429 ||
      (response.status === 403 && response.headers.get('x-ratelimit-remaining') === '0')
    ) {
      return Response.json({ error: getRateLimitMessage(response) }, { status: 429 })
    }

    if (response.ok) {
      const release = githubReleaseSchema.parse(await response.json())
      return Response.json(setCachedUpdate(getProjectUpdate(release)))
    }
  } catch (error) {
    console.error('Check vnweb update failed:', error)
    if (error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError')) {
      return Response.json({ error: '连接 GitHub 超时，请稍后重试' }, { status: 504 })
    }
  }

  return Response.json({ error: '暂时无法读取 GitHub 发布信息' }, { status: 502 })
}
