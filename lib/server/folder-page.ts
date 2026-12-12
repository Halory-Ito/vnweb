import { asc, desc, count, inArray, max, sql } from 'drizzle-orm'

import { CGTable as cg, CharacterTable as chars, GameInfoTable } from '@/db/schema'
import { db } from '@/lib/drizzle'

type Game = Pick<
  typeof GameInfoTable.$inferSelect,
  'id' | 'name' | 'nameCn' | 'cover' | 'bg' | 'nsfw'
>
export function pageSlice<T>(items: T[], params: URLSearchParams) {
  const size = Number(params.get('pageSize'))
  if (!Number.isSafeInteger(size) || size < 1) return items
  const page = Math.max(
    1,
    Math.min(Math.ceil(items.length / size), Math.floor(Number(params.get('page')) || 1)),
  )
  return items.slice((page - 1) * size, page * size)
}

// 先聚合每个游戏的数量与排序字段，保留原来的中文名称排序，再只加载当前页的预览。
export async function folderPage(
  kind: 'cg' | 'character',
  games: Game[],
  sort: string,
  params: URLSearchParams,
) {
  const stats =
    kind === 'cg'
      ? await db
          .select({
            gameId: cg.gameId,
            n: count(),
            maxId: max(cg.id),
            size: sql<number>`coalesce(sum(${cg.fileSize}),0)`,
            latest: sql<string>`max(coalesce(nullif(${cg.updatedAt},''),${cg.createdAt},''))`,
          })
          .from(cg)
          .groupBy(cg.gameId)
      : (
          await db.select({ gameId: chars.gameId, n: count() }).from(chars).groupBy(chars.gameId)
        ).map((row) => ({ ...row, maxId: 0, size: 0, latest: '' }))
  const lookup = new Map(stats.map((row) => [row.gameId, row]))
  const folders = games.flatMap((game) => {
    const stat = lookup.get(game.id)
    return stat
      ? [
          {
            gameId: game.id,
            gameName: game.name,
            gameNameCn: game.nameCn,
            gameCover: game.cover ?? '',
            gameBg: game.bg ?? '',
            nsfw: Boolean(game.nsfw),
            matchedCount: stat.n,
          },
        ]
      : []
  })
  folders.sort((a, b) => {
    const x = lookup.get(a.gameId)!,
      y = lookup.get(b.gameId)!
    if (sort === 'name_asc')
      return (
        (a.gameNameCn || a.gameName).localeCompare(b.gameNameCn || b.gameName, 'zh-CN') ||
        b.gameId - a.gameId
      )
    const order = sort === 'recent' ? y.latest.localeCompare(x.latest) : y.n - x.n
    return order || (y.maxId ?? 0) - (x.maxId ?? 0) || b.gameId - a.gameId
  })
  const page = pageSlice(folders, params)
  const ids = page.map((f) => f.gameId)
  const total = folders.length
  const countAll = folders.reduce((sum, f) => sum + f.matchedCount, 0)
  const totalGames = games.length
  if (kind === 'cg') {
    const rows = ids.length
      ? await db
          .select({
            gameId: cg.gameId,
            id: cg.id,
            name: cg.name,
            url: cg.url,
            thumbnail: cg.thumbnail,
            category: cg.category,
          })
          .from(cg)
          .where(inArray(cg.gameId, ids))
          .orderBy(asc(cg.sortOrder), desc(cg.id))
      : []
    const previews = groupPreviews(rows.filter((r) => (r.thumbnail || r.url).trim()))
    const items = page.map((f) => {
      const stat = lookup.get(f.gameId)!
      return {
        ...f,
        cgCount: f.matchedCount,
        totalFileSize: stat.size,
        latestUpdatedAt: stat.latest,
        previewCgs: (previews.get(f.gameId) ?? []).map((r) => ({
          id: r.id,
          name: r.name ?? '',
          url: r.url,
          thumbnail: r.thumbnail ?? '',
          category: r.category?.trim() ?? '',
        })),
      }
    })
    return { total, items, summary: { totalGames, gamesWithCgs: total, totalCgs: countAll } }
  }
  const rows = ids.length
    ? await db
        .select({
          gameId: chars.gameId,
          id: chars.id,
          name: chars.name,
          vndbId: chars.vndbId,
          original: chars.original,
          imageUrl: chars.imageUrl,
        })
        .from(chars)
        .where(inArray(chars.gameId, ids))
        .orderBy(desc(sql`length(trim(coalesce(${chars.imageUrl},'')))>0`), chars.id)
    : []
  const previews = groupPreviews(rows)
  const items = page.map((f) => ({
    ...f,
    characterCount: f.matchedCount,
    previewCharacters: (previews.get(f.gameId) ?? []).map((r) => ({
      id: r.id,
      name: r.name,
      vndbId: r.vndbId,
      original: r.original ?? '',
      imageUrl: r.imageUrl ?? '',
    })),
  }))
  return {
    total,
    items,
    summary: { totalGames, gamesWithCharacters: total, totalCharacters: countAll },
  }
}
function groupPreviews<T extends { gameId: number }>(rows: T[]) {
  const groups = new Map<number, T[]>()
  for (const row of rows) {
    const list = groups.get(row.gameId) ?? []
    if (list.length < 3) list.push(row)
    groups.set(row.gameId, list)
  }
  return groups
}
