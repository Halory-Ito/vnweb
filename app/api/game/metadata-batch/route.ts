import { eq } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'

import { GameInfoTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import { localizeGameImageFields } from '@/lib/server/game-image-storage'
import { isPlatformEnabledOnServer } from '@/lib/server/platform-visibility'
import { searchGameIdByProvider, fetchGameInfoByProvider } from '@/lib/server/scan-providers'
import {
  isMetadataProvider,
  metadataImageCategory,
  type MetadataProvider,
} from '@/lib/settings/platform-visibility'
import { SGDBClient } from '@/lib/vndb-client'

import type { GameInfo } from '@/types/game'

type IncomingMetadata = GameInfo & {
  icon?: string
  logo?: string
  bg?: string
}

type MergeStrategy = 'replace' | 'merge' | 'append'

type UpdatableField =
  | 'date'
  | 'cover'
  | 'icon'
  | 'logo'
  | 'bg'
  | 'summary'
  | 'name'
  | 'nameCn'
  | 'tags'
  | 'nsfw'
  | 'ailases'
  | 'platforms'
  | 'gameType'
  | 'gameEngine'
  | 'music'
  | 'script'
  | 'graphic'
  | 'originalPainter'
  | 'animationProduction'
  | 'developer'
  | 'publisher'
  | 'programmer'

type Payload = {
  gameIds?: number[]
  provider?: MetadataProvider
  query?: string
  fields?: UpdatableField[]
  strategy?: MergeStrategy
}

type SGDBGame = {
  id?: number
  name?: string
  release_date?: number
}

type SGDBImage = {
  url?: string | URL
}

const pickFirstImageUrl = (images: unknown[]) => {
  const first = images[0] as { url?: string | URL } | undefined
  const raw = first?.url
  return typeof raw === 'string' ? raw : raw?.toString() || ''
}

const parseCsv = (value: string) =>
  value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)

const uniqueList = (items: string[]) => {
  const seen = new Set<string>()
  const result: string[] = []
  for (const item of items) {
    const normalized = item.trim()
    if (!normalized) {
      continue
    }
    if (seen.has(normalized)) {
      continue
    }
    seen.add(normalized)
    result.push(normalized)
  }
  return result
}

const toGameInfoSnapshot = (row: {
  date: string
  cover: string | null
  icon: string | null
  logo: string | null
  bg: string | null
  summary: string
  name: string
  nameCn: string
  tags: string
  nsfw: number
  ailases: string
  platforms: string
  gameType: string
  gameEngine: string
  music: string
  script: string
  graphic: string
  originalPainter: string
  animationProduction: string
  developer: string
  publisher: string
  programmer: string
}) => {
  return {
    date: row.date,
    cover: row.cover || '',
    icon: row.icon || '',
    logo: row.logo || '',
    bg: row.bg || '',
    summary: row.summary,
    name: row.name,
    nameCn: row.nameCn,
    tags: parseCsv(row.tags),
    nsfw: row.nsfw === 1,
    ailases: parseCsv(row.ailases),
    platforms: parseCsv(row.platforms),
    gameType: row.gameType,
    gameEngine: row.gameEngine,
    music: row.music,
    script: row.script,
    graphic: row.graphic,
    originalPainter: row.originalPainter,
    animationProduction: row.animationProduction,
    developer: row.developer,
    publisher: row.publisher,
    programmer: row.programmer,
  }
}

const toSGDBGameInfo = (
  game?: SGDBGame,
  grids: SGDBImage[] = [],
  icons: SGDBImage[] = [],
  logos: SGDBImage[] = [],
  heroes: SGDBImage[] = [],
): IncomingMetadata => {
  const cover = pickFirstImageUrl(grids)
  const releaseDate =
    typeof game?.release_date === 'number' && game.release_date > 0
      ? new Date(game.release_date * 1000).toISOString().slice(0, 10)
      : ''

  return {
    date: releaseDate,
    cover,
    icon: pickFirstImageUrl(icons),
    logo: pickFirstImageUrl(logos),
    bg: pickFirstImageUrl(heroes),
    summary: '',
    name: game?.name ?? '',
    nameCn: game?.name ?? '',
    tags: [],
    nsfw: false,
    ailases: [],
    platforms: [],
    gameType: '',
    gameEngine: '',
    websites: [],
    links: [],
    music: '',
    script: '',
    graphic: '',
    originalPainter: '',
    animationProduction: '',
    developer: '',
    publisher: '',
    programmer: '',
  }
}

async function fetchByProvider(
  provider: MetadataProvider,
  id: string,
  fields: UpdatableField[],
): Promise<IncomingMetadata | null> {
  if (provider !== 'steamgriddb') return fetchGameInfoByProvider(provider, id)
  const gameId = Number(id)
  const game = (await SGDBClient.getGameById(gameId)) as SGDBGame
  const grids = fields.includes('cover')
    ? ((await SGDBClient.getGridsById(gameId)) as unknown as SGDBImage[])
    : []
  const icons = fields.includes('icon')
    ? ((await SGDBClient.getIconsById(gameId)) as unknown as SGDBImage[])
    : []
  const logos = fields.includes('logo')
    ? ((await SGDBClient.getLogosById(gameId)) as unknown as SGDBImage[])
    : []
  const heroes = fields.includes('bg')
    ? ((await SGDBClient.getHeroesById(gameId)) as unknown as SGDBImage[])
    : []
  return toSGDBGameInfo(game, grids, icons, logos, heroes)
}

const resolveMatchedId = async (provider: MetadataProvider, query: string) => {
  const trimmed = query.trim()
  if (!trimmed) {
    return null
  }

  if (provider === 'vndb' && /^v?\d+$/i.test(trimmed)) return 'v' + trimmed.replace(/^v/i, '')
  if (provider === 'ymgal' && /^ga\d+$/i.test(trimmed)) return trimmed
  if (/^\d+$/.test(trimmed)) return trimmed
  return searchGameIdByProvider(provider, trimmed)
}

const mergeTextField = (
  field: UpdatableField,
  currentValue: string,
  incomingValue: string,
  strategy: MergeStrategy,
) => {
  const current = (currentValue || '').trim()
  const incoming = (incomingValue || '').trim()

  if (strategy === 'replace') {
    return incoming
  }

  if (strategy === 'merge') {
    return current || incoming
  }

  if (!incoming) {
    return current
  }
  if (!current) {
    return incoming
  }
  if (current.includes(incoming)) {
    return current
  }

  const separator = field === 'summary' ? '\n\n' : ' / '
  return `${current}${separator}${incoming}`
}

const mergeListField = (current: string[], incoming: string[], strategy: MergeStrategy) => {
  if (strategy === 'replace') {
    return uniqueList(incoming)
  }

  if (strategy === 'merge') {
    return uniqueList([...current, ...incoming])
  }

  return uniqueList([...current, ...incoming])
}

const mergeBoolField = (current: boolean, incoming: boolean, strategy: MergeStrategy) => {
  if (strategy === 'replace') {
    return incoming
  }

  return current || incoming
}

const updateBatchMetadata = async (req: NextRequest) => {
  try {
    const body = (await req.json().catch(() => ({}))) as Payload
    const gameIds = Array.isArray(body.gameIds)
      ? body.gameIds.filter((id): id is number => Number.isInteger(id) && id > 0)
      : []

    const provider = body.provider
    const strategy = body.strategy
    const customQuery = String(body.query || '').trim()
    const fields = Array.isArray(body.fields)
      ? body.fields.filter((field): field is UpdatableField =>
          [
            'date',
            'cover',
            'icon',
            'logo',
            'bg',
            'summary',
            'name',
            'nameCn',
            'tags',
            'nsfw',
            'ailases',
            'platforms',
            'gameType',
            'gameEngine',
            'music',
            'script',
            'graphic',
            'originalPainter',
            'animationProduction',
            'developer',
            'publisher',
            'programmer',
          ].includes(field),
        )
      : []

    if (!provider || !isMetadataProvider(provider)) {
      return NextResponse.json({ error: 'Invalid provider' }, { status: 400 })
    }

    if (!(await isPlatformEnabledOnServer(provider, 'game-metadata')))
      return NextResponse.json({ error: '游戏资料数据源已停用' }, { status: 403 })
    for (const field of new Set(fields)) {
      const category = metadataImageCategory(provider, field)
      if (category === null || (category && !(await isPlatformEnabledOnServer(provider, category))))
        return NextResponse.json(
          { error: '所选图片来源已停用或不受支持，请重新选择字段' },
          { status: 403 },
        )
    }
    if (!strategy || !['replace', 'merge', 'append'].includes(strategy)) {
      return NextResponse.json({ error: 'Invalid strategy' }, { status: 400 })
    }

    if (gameIds.length === 0) {
      return NextResponse.json({ error: 'No game ids' }, { status: 400 })
    }

    if (fields.length === 0) {
      return NextResponse.json({ error: 'No fields selected' }, { status: 400 })
    }

    let updatedCount = 0
    let skippedCount = 0
    let failedCount = 0

    for (const gameId of gameIds) {
      try {
        const rows = await db
          .select({
            id: GameInfoTable.id,
            date: GameInfoTable.date,
            cover: GameInfoTable.cover,
            icon: GameInfoTable.icon,
            logo: GameInfoTable.logo,
            bg: GameInfoTable.bg,
            summary: GameInfoTable.summary,
            name: GameInfoTable.name,
            nameCn: GameInfoTable.nameCn,
            tags: GameInfoTable.tags,
            nsfw: GameInfoTable.nsfw,
            ailases: GameInfoTable.ailases,
            platforms: GameInfoTable.platforms,
            gameType: GameInfoTable.gameType,
            gameEngine: GameInfoTable.gameEngine,
            music: GameInfoTable.music,
            script: GameInfoTable.script,
            graphic: GameInfoTable.graphic,
            originalPainter: GameInfoTable.originalPainter,
            animationProduction: GameInfoTable.animationProduction,
            developer: GameInfoTable.developer,
            publisher: GameInfoTable.publisher,
            programmer: GameInfoTable.programmer,
          })
          .from(GameInfoTable)
          .where(eq(GameInfoTable.id, gameId))
          .limit(1)

        const currentRow = rows[0]
        if (!currentRow) {
          skippedCount += 1
          continue
        }

        const fallbackKeyword = (currentRow.nameCn || currentRow.name || '').trim()
        const effectiveQuery = customQuery || fallbackKeyword
        if (!effectiveQuery) {
          skippedCount += 1
          continue
        }

        const matchedId = await resolveMatchedId(provider, effectiveQuery)
        if (!matchedId) {
          skippedCount += 1
          continue
        }

        const incoming = await fetchByProvider(provider, matchedId, fields)
        if (!incoming) {
          skippedCount++
          continue
        }
        const current = toGameInfoSnapshot(currentRow)

        const namingGameName = (
          incoming.nameCn ||
          incoming.name ||
          current.nameCn ||
          current.name
        ).trim()
        const namingReleaseDate = (incoming.date || current.date || '').trim()

        const localizedImages = await localizeGameImageFields({
          gameName: namingGameName || `game_${gameId}`,
          releaseDate: namingReleaseDate,
          cover: fields.includes('cover') ? String(incoming.cover || '') : '',
          bg: fields.includes('bg') ? String(incoming.bg || '') : '',
          icon: fields.includes('icon') ? String(incoming.icon || '') : '',
          logo: fields.includes('logo') ? String(incoming.logo || '') : '',
        })

        const resolvedIncoming = {
          ...incoming,
          cover: localizedImages.cover || incoming.cover || '',
          bg: localizedImages.bg || incoming.bg || '',
          icon: localizedImages.icon || incoming.icon || '',
          logo: localizedImages.logo || incoming.logo || '',
        }

        const patch: Partial<{
          date: string
          cover: string
          icon: string
          logo: string
          bg: string
          summary: string
          name: string
          nameCn: string
          tags: string
          nsfw: number
          ailases: string
          platforms: string
          gameType: string
          gameEngine: string
          music: string
          script: string
          graphic: string
          originalPainter: string
          animationProduction: string
          developer: string
          publisher: string
          programmer: string
          updatedAt: string
        }> = {
          updatedAt: new Date().toISOString(),
        }

        for (const field of fields) {
          const value = resolvedIncoming[field]
          if (value == null || value === '' || (Array.isArray(value) && !value.length)) continue
          if (field === 'nsfw' && provider !== 'bangumi' && provider !== 'ymgal') continue
          switch (field) {
            case 'date':
            case 'cover':
            case 'icon':
            case 'logo':
            case 'bg':
            case 'summary':
            case 'name':
            case 'nameCn':
            case 'gameType':
            case 'gameEngine':
            case 'music':
            case 'script':
            case 'graphic':
            case 'originalPainter':
            case 'animationProduction':
            case 'developer':
            case 'publisher':
            case 'programmer': {
              const nextValue = mergeTextField(
                field,
                String(current[field] || ''),
                String(resolvedIncoming[field] || ''),
                strategy,
              )

              if (field === 'date') patch.date = nextValue
              if (field === 'cover') patch.cover = nextValue
              if (field === 'icon') patch.icon = nextValue
              if (field === 'logo') patch.logo = nextValue
              if (field === 'bg') patch.bg = nextValue
              if (field === 'summary') patch.summary = nextValue
              if (field === 'name') patch.name = nextValue
              if (field === 'nameCn') patch.nameCn = nextValue
              if (field === 'gameType') patch.gameType = nextValue
              if (field === 'gameEngine') patch.gameEngine = nextValue
              if (field === 'music') patch.music = nextValue
              if (field === 'script') patch.script = nextValue
              if (field === 'graphic') patch.graphic = nextValue
              if (field === 'originalPainter') patch.originalPainter = nextValue
              if (field === 'animationProduction') {
                patch.animationProduction = nextValue
              }
              if (field === 'developer') patch.developer = nextValue
              if (field === 'publisher') patch.publisher = nextValue
              if (field === 'programmer') patch.programmer = nextValue
              break
            }
            case 'tags': {
              patch.tags = mergeListField(current.tags, resolvedIncoming.tags, strategy).join(',')
              break
            }
            case 'ailases': {
              patch.ailases = mergeListField(
                current.ailases,
                resolvedIncoming.ailases,
                strategy,
              ).join(',')
              break
            }
            case 'platforms': {
              patch.platforms = mergeListField(
                current.platforms,
                resolvedIncoming.platforms,
                strategy,
              ).join(',')
              break
            }
            case 'nsfw': {
              const nextBool = mergeBoolField(
                Boolean(current.nsfw),
                Boolean(resolvedIncoming.nsfw),
                strategy,
              )
              patch.nsfw = nextBool ? 1 : 0
              break
            }
          }
        }

        if (Object.keys(patch).length === 1) {
          skippedCount++
          continue
        }
        await db.update(GameInfoTable).set(patch).where(eq(GameInfoTable.id, gameId))
        updatedCount += 1
      } catch {
        failedCount += 1
      }
    }

    return NextResponse.json({
      data: {
        updatedCount,
        skippedCount,
        failedCount,
      },
    })
  } catch (error) {
    console.error('Batch metadata update failed:', error)
    return NextResponse.json(
      { error: (error as Error).message || 'Batch metadata update failed' },
      { status: 500 },
    )
  }
}

export { updateBatchMetadata as POST }
