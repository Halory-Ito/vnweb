import { z } from 'zod'

import { projectInfo } from './project-info'

export const githubReleaseSchema = z.object({
  tag_name: z.string().min(1),
  name: z.string().nullable().optional(),
  body: z.string().nullable().optional(),
  assets: z.array(
    z.object({
      name: z.string(),
      browser_download_url: z.string().optional(),
    }),
  ),
})

type UpdateStatus = 'available' | 'current' | 'unknown'

export type ProjectUpdate =
  | { status: 'unpublished' }
  | {
      status: UpdateStatus
      version: string
      url: string
      downloadUrl?: string
      notes?: string
    }

type ParsedSemver = {
  major: number
  minor: number
  patch: number
  prerelease: string[]
}

const SEMVER_PATTERN = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/
const INSTALLER_PATTERN = /^vnweb_(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)_x64-setup\.exe$/

function extractVersion(value: string | null | undefined): string | undefined {
  if (!value) return undefined
  const match = SEMVER_PATTERN.exec(value.trim())
  if (!match) return undefined
  return match[4]
    ? `${match[1]}.${match[2]}.${match[3]}-${match[4]}`
    : `${match[1]}.${match[2]}.${match[3]}`
}

function parseSemver(value: string | undefined): ParsedSemver | undefined {
  if (!value) return undefined
  const match = SEMVER_PATTERN.exec(value.trim())
  if (!match) return undefined

  const prerelease = match[4] ? match[4].split('.').filter(Boolean) : []
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    prerelease,
  }
}

function comparePrereleaseIdentifiers(a: string, b: string): number {
  const aIsNum = /^\d+$/.test(a)
  const bIsNum = /^\d+$/.test(b)
  if (aIsNum && bIsNum) return Number(a) - Number(b)
  if (aIsNum) return -1
  if (bIsNum) return 1
  if (a === b) return 0
  return a < b ? -1 : 1
}

function compareVersions(latest: string | undefined, current: string): number | undefined {
  const latestSemver = parseSemver(latest)
  const currentSemver = parseSemver(current)
  if (!latestSemver || !currentSemver) return undefined

  const coreDiff =
    latestSemver.major - currentSemver.major ||
    latestSemver.minor - currentSemver.minor ||
    latestSemver.patch - currentSemver.patch
  if (coreDiff !== 0) return coreDiff

  const aPre = latestSemver.prerelease
  const bPre = currentSemver.prerelease
  if (aPre.length === 0 && bPre.length === 0) return 0
  if (aPre.length === 0) return 1
  if (bPre.length === 0) return -1

  const length = Math.min(aPre.length, bPre.length)
  for (let i = 0; i < length; i += 1) {
    const diff = comparePrereleaseIdentifiers(aPre[i], bPre[i])
    if (diff !== 0) return diff
  }

  return aPre.length - bPre.length
}

function resolveSafeDownloadUrl(url: string | undefined): string | undefined {
  if (!url) return undefined
  try {
    const parsed = new URL(url)
    if (parsed.protocol === 'https:' && parsed.hostname === 'github.com') {
      return parsed.toString()
    }
  } catch {
    return undefined
  }
  return undefined
}

export function getProjectUpdate(release: z.infer<typeof githubReleaseSchema>): ProjectUpdate {
  const tag = release.tag_name
  const tagVersion = extractVersion(tag)
  const titleVersion = extractVersion(release.name)
  const installer = release.assets.find(({ name }) => name.endsWith('_x64-setup.exe'))
  const installerVersion = INSTALLER_PATTERN.exec(installer?.name ?? '')?.[1]
  const latestVersion = tagVersion ?? titleVersion ?? installerVersion
  const versionDifference = compareVersions(latestVersion, projectInfo.version)

  let status: UpdateStatus = 'unknown'
  if (versionDifference !== undefined) {
    status = versionDifference > 0 ? 'available' : 'current'
  }

  const downloadUrl = resolveSafeDownloadUrl(installer?.browser_download_url)
  const notes = release.body?.trim() || undefined

  return {
    status,
    version: latestVersion ? `v${latestVersion}` : tag,
    url: `${projectInfo.releasesUrl}/tag/${encodeURIComponent(tag)}`,
    ...(downloadUrl ? { downloadUrl } : {}),
    ...(notes ? { notes } : {}),
  }
}
