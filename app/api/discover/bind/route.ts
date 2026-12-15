import { eq } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

import { GameIdMapTable, GameInfoTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import { checkGameBinding, GameBindingConflict } from '@/lib/server/game-binding'

const bindSchema = z.object({
  gameId: z.number().int().positive(),
  provider: z.enum(['vndb', 'bangumi', 'steam', 'ymgal']),
  externalId: z.string().trim().min(1).max(120),
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null)
    const parsed = bindSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: '绑定参数无效' }, { status: 400 })
    }

    const { gameId } = parsed.data
    return await db.transaction(async (tx) => {
      const existing = await tx
        .select({ id: GameInfoTable.id })
        .from(GameInfoTable)
        .where(eq(GameInfoTable.id, gameId))
        .limit(1)

      if (!existing[0]) {
        return NextResponse.json({ error: '目标游戏不存在' }, { status: 404 })
      }

      const linked = await checkGameBinding(tx, parsed.data, gameId)
      if (!linked) await tx.insert(GameIdMapTable).values(parsed.data)
      return NextResponse.json({ data: { gameId } })
    })
  } catch (error) {
    if (error instanceof GameBindingConflict) {
      return NextResponse.json({ error: error.message }, { status: 409 })
    }
    console.error('Bind discover game failed:', error)
    return NextResponse.json({ error: '绑定游戏失败，请稍后重试' }, { status: 500 })
  }
}
