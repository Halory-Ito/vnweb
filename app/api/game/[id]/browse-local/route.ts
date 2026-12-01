import { eq } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'
import { spawn } from 'node:child_process'
import path from 'node:path'

import { GamePlayTable } from '@/db/schema'
import { db } from '@/lib/drizzle'
import { isLocalGameRequest, resolveLocalGameExecutable } from '@/lib/server/game-launch-security'

const openGameLocalFile = async (
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) => {
  if (!isLocalGameRequest(req)) {
    return NextResponse.json({ error: '请从本机的 vnweb 页面打开游戏文件' }, { status: 403 })
  }

  try {
    const { id } = await context.params
    const gameId = Number(id)

    if (!Number.isInteger(gameId) || gameId <= 0) {
      return NextResponse.json({ error: '无效的游戏 id' }, { status: 400 })
    }

    const playRows = await db
      .select({
        exePath: GamePlayTable.exePath,
      })
      .from(GamePlayTable)
      .where(eq(GamePlayTable.gameId, gameId))
      .limit(1)

    const storedExePath = playRows[0]?.exePath?.trim()
    if (!storedExePath) {
      return NextResponse.json(
        {
          error: '请先添加游戏可执行路径',
          requireExePath: true,
        },
        { status: 400 },
      )
    }

    const exePath = await resolveLocalGameExecutable(storedExePath)
    if (!exePath) {
      return NextResponse.json({ error: '请选择有效的本地 .exe 文件' }, { status: 400 })
    }

    const explorer = path.win32.join(process.env.SystemRoot || 'C:\\Windows', 'explorer.exe')
    const child = spawn(explorer, [`/select,"${exePath}"`], {
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
      windowsVerbatimArguments: true,
    })
    await new Promise<void>((resolve, reject) => {
      child.once('spawn', resolve)
      child.once('error', reject)
    })
    child.unref()

    return NextResponse.json({
      data: {
        opened: true,
        exePath,
      },
    })
  } catch (error) {
    console.error('Browse local file failed:', error)
    return NextResponse.json(
      { error: (error as Error).message || '打开本地文件失败' },
      { status: 500 },
    )
  }
}

export { openGameLocalFile as POST }
