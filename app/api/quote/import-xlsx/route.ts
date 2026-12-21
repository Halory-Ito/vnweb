import { inArray } from 'drizzle-orm'

import { CharacterTable, GameInfoTable, GameQuoteTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import { readQuoteWorkbook } from '@/lib/server/quote-workbook'

import type { QuoteImportResult } from '@/types'

type Quote = typeof GameQuoteTable.$inferInsert
function key(q: Quote) {
  return JSON.stringify([q.gameId, q.characterId || '', q.content.trim(), q.context?.trim() || ''])
}

export async function POST(request: Request) {
  const limit = 10 * 1024 * 1024
  if (Number(request.headers.get('content-length')) > limit)
    return Response.json({ error: '文件不能超过 10 MB' }, { status: 413 })
  let rows
  try {
    const bytes = await request.arrayBuffer()
    if (bytes.byteLength > limit)
      return Response.json({ error: '文件不能超过 10 MB' }, { status: 413 })
    rows = await readQuoteWorkbook(bytes)
  } catch {
    return Response.json(
      { error: '请使用摘录导出的 XLSX 格式，检查表头和数据是否完整' },
      { status: 400 },
    )
  }
  const result: QuoteImportResult = { imported: 0, duplicates: 0, skipped: 0, issues: [] }
  function skip(index: number, reason: string) {
    result.skipped++
    if (result.issues.length < 5) result.issues.push('第 ' + index + ' 行' + reason)
  }
  try {
    const games = await db
      .select({ id: GameInfoTable.id, name: GameInfoTable.name, cn: GameInfoTable.nameCn })
      .from(GameInfoTable)
    const grouped = new Map<number, typeof rows>()
    for (const row of rows) {
      if (!row.content) {
        skip(row.index, '缺少台词')
        continue
      }
      const matches = games.filter((g) =>
        row.original
          ? g.name?.trim() === row.original
          : row.name && (g.name?.trim() === row.name || g.cn?.trim() === row.name),
      )
      const candidates =
        matches.length > 1 && row.name ? matches.filter((g) => g.cn?.trim() === row.name) : matches
      const game = candidates[0]
      if (!game || candidates.length !== 1) {
        skip(row.index, '游戏未匹配或重名')
        continue
      }
      const group = grouped.get(game.id) ?? []
      group.push(row)
      grouped.set(game.id, group)
    }
    const ids = [...grouped.keys()]
    const now = new Date().toISOString()
    await db.transaction(async (tx) => {
      for (let i = 0; i < ids.length; i += 400) {
        const batch = ids.slice(i, i + 400)
        const characters = await tx
          .select({
            gameId: CharacterTable.gameId,
            name: CharacterTable.name,
            id: CharacterTable.vndbId,
          })
          .from(CharacterTable)
          .where(inArray(CharacterTable.gameId, batch))
        const previous = await tx
          .select()
          .from(GameQuoteTable)
          .where(inArray(GameQuoteTable.gameId, batch))
        const seen = new Set(previous.map(key))
        const inserts: Quote[] = []
        for (const gameId of batch) {
          const cast = characters.filter((c) => c.gameId === gameId)
          for (const row of grouped.get(gameId) ?? []) {
            const matches = row.character ? cast.filter((c) => c.name.trim() === row.character) : []
            if (row.character && matches.length !== 1) {
              skip(row.index, '角色未匹配或重名')
              continue
            }
            const quote = {
              gameId,
              characterId: matches[0]?.id ?? '',
              content: row.content,
              context: row.context,
              createdAt: row.createdAt ?? now,
              updatedAt: now,
            }
            const identity = key(quote)
            if (seen.has(identity)) {
              result.duplicates++
              continue
            }
            seen.add(identity)
            inserts.push(quote)
          }
        }
        for (let j = 0; j < inserts.length; j += 100)
          await tx.insert(GameQuoteTable).values(inserts.slice(j, j + 100))
        result.imported += inserts.length
      }
    })
    return Response.json(result)
  } catch (error) {
    console.error('Quote import failed', error)
    return Response.json({ error: '摘录导入失败，未写入数据' }, { status: 500 })
  }
}
