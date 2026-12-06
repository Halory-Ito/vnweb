import { Command } from 'commander'
import { desc, eq, or, sql } from 'drizzle-orm'
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import readline from 'node:readline'

import { CollectionGameTable, CollectionTable, GameInfoTable, GamePlayTable } from '../db/schema'
import {
  GAME_TRACKING_MODE_OPTIONS,
  normalizeGameTrackingMode,
  resolveEffectiveTrackingTarget,
} from '../lib/game-tracking'
import packageInfo from '../package.json'
import {
  extractTrailingPagination,
  formatCompactDuration,
  formatDateOnly,
  formatDuration,
  formatGameStatus,
  renderBoxTable,
  resolvePagination,
  style,
} from './tui-format'

async function loadDbRuntime() {
  const [{ ensureRuntimeInitialized }, { db }] = await Promise.all([
    import('../lib/server/bootstrap'),
    import('../lib/drizzle'),
  ])
  await ensureRuntimeInitialized()
  return db
}

type GameRow = {
  id: number
  name: string
  nameCn: string
  exePath: string
  status: number
  isRunning: number
  totalPlayTime: number
  lastLaunchedAt: string
}

const normalizeWindowsPathInput = (value: string) => {
  const trimmed = value.trim()
  if (!trimmed) {
    return ''
  }

  const withBackslash = trimmed.replace(/\//g, '\\')
  return path.win32.normalize(withBackslash)
}

const escapeLikePattern = (value: string) =>
  value.replaceAll('\\', '\\\\').replaceAll('%', '\\%').replaceAll('_', '\\_')

const renderPaginatedGameTable = (
  rows: GameRow[],
  page: number,
  pageSize: number,
  title: string,
  commandPrefix: string,
) => {
  if (rows.length === 0) {
    console.log(style.dim(`\n${title} — 暂无匹配游戏\n`))
    return
  }

  const totalPages = Math.ceil(rows.length / pageSize)
  const safePage = Math.max(1, Math.min(page, totalPages))
  const start = (safePage - 1) * pageSize
  const pageRows = rows.slice(start, start + pageSize)

  const headerLine = `${style.boldCyan(title)}  ${style.dim(`第 ${safePage}/${totalPages} 页 · 共 ${rows.length} 款`)}`
  console.log(`\n${headerLine}`)

  const tableRows = pageRows.map((item) => [
    style.cyan(String(item.id)),
    item.nameCn || item.name,
    formatGameStatus(item.status, (item.isRunning ?? 0) === 1),
    formatCompactDuration(item.totalPlayTime ?? 0),
    formatDateOnly(item.lastLaunchedAt),
  ])

  console.log(
    renderBoxTable(
      [
        { header: 'ID', align: 'right', minWidth: 3 },
        { header: '名称', align: 'left', minWidth: 16, flex: true },
        { header: '状态', align: 'left', minWidth: 8 },
        { header: '时长', align: 'right', minWidth: 7 },
        { header: '最近游玩', align: 'left', minWidth: 10 },
      ],
      tableRows,
    ),
  )

  const hints: string[] = []
  if (safePage > 1) hints.push(`上一页: ${commandPrefix} ${safePage - 1} ${pageSize}`)
  if (safePage < totalPages) hints.push(`下一页: ${commandPrefix} ${safePage + 1} ${pageSize}`)
  hints.push('启动: vnweb s <ID>')
  console.log(`${style.dim(hints.join('  ·  '))}\n`)
}

const getGames = async (keyword?: string) => {
  const db = await loadDbRuntime()
  const text = (keyword ?? '').trim()
  const pattern = `%${escapeLikePattern(text.toLowerCase())}%`
  const likeLower = (column: unknown) =>
    sql`LOWER(COALESCE(${column}, '')) LIKE ${pattern} ESCAPE '\\'`

  const whereClause = text
    ? or(
        likeLower(GameInfoTable.name),
        likeLower(GameInfoTable.nameCn),
        likeLower(GameInfoTable.ailases),
        likeLower(GameInfoTable.developer),
      )
    : undefined

  const query = db
    .select({
      id: GameInfoTable.id,
      name: GameInfoTable.name,
      nameCn: GameInfoTable.nameCn,
      exePath: GamePlayTable.exePath,
      status: GamePlayTable.status,
      isRunning: GamePlayTable.isRunning,
      totalPlayTime: GamePlayTable.totalPlayTime,
      lastLaunchedAt: GamePlayTable.lastLaunchedAt,
    })
    .from(GameInfoTable)
    .leftJoin(GamePlayTable, eq(GameInfoTable.id, GamePlayTable.gameId))

  const rows = whereClause
    ? await query
        .where(whereClause)
        .orderBy(
          desc(sql`coalesce(${GamePlayTable.isRunning}, 0)`),
          desc(sql`coalesce(${GamePlayTable.lastLaunchedAt}, '')`),
          desc(sql`coalesce(${GamePlayTable.totalPlayTime}, 0)`),
          desc(GameInfoTable.id),
        )
    : await query.orderBy(
        desc(sql`coalesce(${GamePlayTable.isRunning}, 0)`),
        desc(sql`coalesce(${GamePlayTable.lastLaunchedAt}, '')`),
        desc(sql`coalesce(${GamePlayTable.totalPlayTime}, 0)`),
        desc(GameInfoTable.id),
      )

  return rows.map((item) => ({
    id: item.id,
    name: item.name,
    nameCn: item.nameCn,
    exePath: item.exePath ?? '',
    status: item.status ?? 0,
    isRunning: item.isRunning ?? 0,
    totalPlayTime: item.totalPlayTime ?? 0,
    lastLaunchedAt: item.lastLaunchedAt ?? '',
  }))
}

const listGames = async (page: number, pageSize: number) => {
  const rows = await getGames()
  renderPaginatedGameTable(rows, page, pageSize, '所有游戏', 'vnweb list g')
}

const listCollections = async (page: number, pageSize: number) => {
  const db = await loadDbRuntime()
  const rows = await db
    .select({
      id: CollectionTable.id,
      name: CollectionTable.name,
      gameCount: sql<number>`count(${CollectionGameTable.gameId})`,
    })
    .from(CollectionTable)
    .leftJoin(CollectionGameTable, eq(CollectionTable.id, CollectionGameTable.collectionId))
    .groupBy(CollectionTable.id)
    .orderBy(desc(CollectionTable.id))

  if (rows.length === 0) {
    console.log(style.dim('\n暂无收藏夹\n'))
    return
  }

  const totalPages = Math.ceil(rows.length / pageSize)
  const safePage = Math.max(1, Math.min(page, totalPages))
  const start = (safePage - 1) * pageSize
  const pageRows = rows.slice(start, start + pageSize)

  console.log(
    `\n${style.boldCyan('收藏夹')}  ${style.dim(`第 ${safePage}/${totalPages} 页 · 共 ${rows.length} 个`)}`,
  )
  console.log(
    renderBoxTable(
      [
        { header: 'ID', align: 'right', minWidth: 3 },
        { header: '名称', align: 'left', minWidth: 16, flex: true },
        { header: '游戏数', align: 'right', minWidth: 6 },
      ],
      pageRows.map((row) => [style.cyan(String(row.id)), row.name, String(row.gameCount ?? 0)]),
    ),
  )

  const hints: string[] = []
  if (safePage > 1) hints.push(`上一页: vnweb list c ${safePage - 1} ${pageSize}`)
  if (safePage < totalPages) hints.push(`下一页: vnweb list c ${safePage + 1} ${pageSize}`)
  hints.push('打开: vnweb open <ID或名称>')
  console.log(`${style.dim(hints.join('  ·  '))}\n`)
}

const searchGames = async (keyword: string, page: number, pageSize: number) => {
  const text = keyword.trim()
  if (!text) {
    console.log('请提供关键字，例如: vnweb search 白色相簿 1 20')
    return
  }

  const rows = await getGames(text)
  const safeArg = /\s/.test(text) ? `"${text}"` : text
  renderPaginatedGameTable(rows, page, pageSize, `搜索: ${text}`, `vnweb search ${safeArg}`)
}

const openCollection = async (collectionInput: string, page: number, pageSize: number) => {
  const db = await loadDbRuntime()
  const input = collectionInput.trim()
  if (!input) {
    console.log('请提供收藏夹名称或 ID，例如: vnweb open 我的收藏 1 20')
    return
  }

  const collectionId = Number(input)
  const byId = Number.isInteger(collectionId) && collectionId > 0

  const collections = await db
    .select({ id: CollectionTable.id, name: CollectionTable.name })
    .from(CollectionTable)
    .where(byId ? eq(CollectionTable.id, collectionId) : eq(CollectionTable.name, input))
    .limit(1)

  const collection = collections[0]
  if (!collection) {
    console.log(style.yellow(`未找到收藏夹: ${input}`))
    return
  }

  const rows = await db
    .select({
      id: GameInfoTable.id,
      name: GameInfoTable.name,
      nameCn: GameInfoTable.nameCn,
      exePath: GamePlayTable.exePath,
      status: GamePlayTable.status,
      isRunning: GamePlayTable.isRunning,
      totalPlayTime: GamePlayTable.totalPlayTime,
      lastLaunchedAt: GamePlayTable.lastLaunchedAt,
    })
    .from(CollectionGameTable)
    .innerJoin(GameInfoTable, eq(CollectionGameTable.gameId, GameInfoTable.id))
    .leftJoin(GamePlayTable, eq(GameInfoTable.id, GamePlayTable.gameId))
    .where(eq(CollectionGameTable.collectionId, collection.id))
    .orderBy(
      desc(sql`coalesce(${GamePlayTable.isRunning}, 0)`),
      desc(sql`coalesce(${GamePlayTable.lastLaunchedAt}, '')`),
      desc(sql`coalesce(${GamePlayTable.totalPlayTime}, 0)`),
      desc(GameInfoTable.id),
    )

  renderPaginatedGameTable(
    rows.map((item) => ({
      id: item.id,
      name: item.name,
      nameCn: item.nameCn,
      exePath: item.exePath ?? '',
      status: item.status ?? 0,
      isRunning: item.isRunning ?? 0,
      totalPlayTime: item.totalPlayTime ?? 0,
      lastLaunchedAt: item.lastLaunchedAt ?? '',
    })),
    page,
    pageSize,
    `收藏夹: ${collection.name}`,
    `vnweb open ${collection.id}`,
  )
}

const startGame = async (targetText?: string) => {
  const db = await loadDbRuntime()
  const { ensureGameTrackingSchema } = await import('../lib/server/game-tracking-schema')
  await ensureGameTrackingSchema()
  const rows = await db
    .select({
      id: GameInfoTable.id,
      name: GameInfoTable.name,
      nameCn: GameInfoTable.nameCn,
      exePath: GamePlayTable.exePath,
      playId: GamePlayTable.id,
      status: GamePlayTable.status,
      isRunning: GamePlayTable.isRunning,
      pid: GamePlayTable.pid,
      totalPlayTime: GamePlayTable.totalPlayTime,
      lastLaunchedAt: GamePlayTable.lastLaunchedAt,
      trackingMode: GamePlayTable.trackingMode,
      trackingTarget: GamePlayTable.trackingTarget,
      trackingLastSeenAt: GamePlayTable.trackingLastSeenAt,
      trackingActiveSeconds: GamePlayTable.trackingActiveSeconds,
    })
    .from(GameInfoTable)
    .leftJoin(GamePlayTable, eq(GameInfoTable.id, GamePlayTable.gameId))

  const input = (targetText ?? '').trim()
  if (input) {
    if (/^[1-9]\d*$/.test(input)) {
      const gameId = Number(input)
      const game = rows.find((r) => r.id === gameId)
      if (game) {
        await launchGameRow(game)
      } else {
        console.log(style.yellow(`未找到 ID 为 ${gameId} 的游戏`))
      }
      return
    }

    const lowered = input.toLowerCase()
    const matched = rows.filter(
      (r) => r.nameCn.toLowerCase().includes(lowered) || r.name.toLowerCase().includes(lowered),
    )
    if (matched.length === 0) {
      console.log(style.yellow(`未找到匹配「${input}」的游戏`))
      return
    }
    if (matched.length === 1) {
      await launchGameRow(matched[0])
      return
    }

    console.log(style.yellow(`匹配到多款游戏，请使用具体 ID 启动（vnweb s <ID>）：`))
    renderPaginatedGameTable(
      matched.map((item) => ({
        id: item.id,
        name: item.name,
        nameCn: item.nameCn,
        exePath: item.exePath ?? '',
        status: item.status ?? 0,
        isRunning: item.isRunning ?? 0,
        totalPlayTime: item.totalPlayTime ?? 0,
        lastLaunchedAt: item.lastLaunchedAt ?? '',
      })),
      1,
      10,
      `候选游戏: ${input}`,
      `vnweb search ${input}`,
    )
    return
  }

  const launchedRows = rows.filter((r) => r.lastLaunchedAt)
  if (launchedRows.length === 0) {
    console.log(style.yellow('没有最近启动过的游戏，请指定游戏 ID 或名称。'))
    return
  }

  const latestGame = launchedRows.sort(
    (a, b) => new Date(b.lastLaunchedAt!).getTime() - new Date(a.lastLaunchedAt!).getTime(),
  )[0]
  console.log(
    `${style.dim('快速启动最近游戏:')} ${style.boldCyan(latestGame.nameCn || latestGame.name)}`,
  )
  await launchGameRow(latestGame)
}

const launchGameRow = async (game: {
  id: number
  name: string
  nameCn: string
  exePath: string | null
  playId: number | null
  isRunning: number | null
  pid: number | null
  lastLaunchedAt: string | null
  trackingMode: string | null
  trackingTarget: string | null
  trackingLastSeenAt: string | null
  trackingActiveSeconds: number | null
}) => {
  const db = await loadDbRuntime()
  const gameTitle = game.nameCn || game.name
  const finalExePath = normalizeWindowsPathInput(game.exePath ?? '')
  if (!finalExePath) {
    console.log(style.yellow('该游戏未配置 exe 路径，请先在系统中配置后再启动。'))
    return
  }

  if (!path.win32.isAbsolute(finalExePath)) {
    console.log(style.yellow('exe 路径必须是绝对路径。'))
    return
  }

  try {
    await fs.promises.access(finalExePath, fs.constants.F_OK)
  } catch {
    console.log(style.red(`找不到可执行文件: ${finalExePath}`))
    return
  }

  let activePid = Number(game.pid ?? 0)
  let sessionStartedAtMs = Date.now()
  let initialActiveSeconds = 0

  if ((game.isRunning ?? 0) === 1) {
    const parsedStart = game.lastLaunchedAt ? Date.parse(game.lastLaunchedAt) : Number.NaN
    if (Number.isFinite(parsedStart)) {
      sessionStartedAtMs = parsedStart
    }
    const savedActive = Math.max(0, Math.floor(game.trackingActiveSeconds ?? 0))
    initialActiveSeconds = game.trackingLastSeenAt?.trim()
      ? savedActive
      : Math.max(savedActive, Math.floor((Date.now() - sessionStartedAtMs) / 1000))
    console.log(`${style.boldGreen('●')} 游戏 ${style.bold(gameTitle)} 已在运行，已附加计时。`)
  } else {
    const { launchMagpieIfEnabled } = await import('../lib/server/magpie-launcher')
    const magpieResult = await launchMagpieIfEnabled({
      gameId: game.id,
      gameName: gameTitle,
      exePath: finalExePath,
    })
    if (magpieResult.status === 'launched') {
      console.log(style.cyan('已联动启动 Magpie'))
    } else if (magpieResult.warning) {
      console.warn(style.yellow(`Magpie 联动提示: ${magpieResult.warning}`))
    }

    console.log(`\n${style.boldCyan('正在启动')}  ${style.bold(gameTitle)}`)
    const child = spawn(finalExePath, [], {
      cwd: path.dirname(finalExePath),
      detached: true,
      stdio: 'ignore',
      windowsHide: false,
    })
    child.unref()
    activePid = child.pid ?? 0

    const launchedAt = new Date().toISOString()
    sessionStartedAtMs = Date.parse(launchedAt)
    initialActiveSeconds = 0
    if (game.playId) {
      await db
        .update(GamePlayTable)
        .set({
          exePath: finalExePath,
          isRunning: 1,
          lastLaunchedAt: launchedAt,
          trackingLastSeenAt: '',
          trackingActiveSeconds: 0,
          pid: activePid,
        })
        .where(eq(GamePlayTable.id, game.playId))
    } else {
      await db.insert(GamePlayTable).values({
        gameId: game.id,
        exePath: finalExePath,
        isRunning: 1,
        lastLaunchedAt: launchedAt,
        trackingLastSeenAt: '',
        trackingActiveSeconds: 0,
        pid: activePid,
      })
    }
  }

  const mode = normalizeGameTrackingMode(game.trackingMode)
  const target = resolveEffectiveTrackingTarget(mode, finalExePath, game.trackingTarget ?? '')
  const modeLabel = GAME_TRACKING_MODE_OPTIONS.find((item) => item.value === mode)?.label ?? mode

  if (target) {
    console.log(style.dim(`追踪模式: ${modeLabel} (${target})`))
    console.log(style.dim('关闭游戏程序将自动保存记录 · 按 q 手动结束 · Ctrl+C 退出\n'))
  } else {
    console.log(style.dim('按 q 结束游戏并保存计时 · Ctrl+C 退出\n'))
  }

  let finished = false
  let elapsed = initialActiveSeconds
  let isFocused = !target
  let trackActiveWindowOnly = true
  let timer: NodeJS.Timeout | null = null

  const renderTick = () => {
    const statusLabel =
      target && trackActiveWindowOnly && !isFocused
        ? style.yellow('● 后台暂停')
        : style.boldGreen('● 运行中')
    const hintText =
      target && trackActiveWindowOnly && !isFocused ? '(窗口未激活 · 按 q 结束)' : '(按 q 结束)'
    process.stdout.write(
      `\r${statusLabel}  ${style.bold(formatDuration(elapsed))}  ${style.dim(hintText)}\x1b[K`,
    )
  }

  const startTimer = () => {
    renderTick()
    timer = setInterval(() => {
      if (!target || isFocused) {
        elapsed += 1
      }
      renderTick()
    }, 1000)
  }

  const pauseTimer = () => {
    if (timer) {
      clearInterval(timer)
      timer = null
    }
    process.stdout.write('\n')
  }

  startTimer()

  readline.emitKeypressEvents(process.stdin)
  if (process.stdin.isTTY) {
    process.stdin.setRawMode(true)
  }

  const cleanup = () => {
    if (timer) {
      clearInterval(timer)
      timer = null
    }
    process.stdin.removeListener('keypress', onKeyPress)
    if (process.stdin.isTTY) {
      process.stdin.setRawMode(false)
    }
  }

  const tracker = target ? await import('../lib/server/game-tracker') : null

  const onKeyPress = async (_str: string, key: readline.Key) => {
    if (finished) {
      return
    }

    if (key.ctrl && key.name === 'c') {
      tracker?.stopAllTracking()
      cleanup()
      process.exit(0)
      return
    }

    if (key.name !== 'q') {
      return
    }

    finished = true

    pauseTimer()
    const liveSnapshot = tracker?.getTrackedGameSnapshot(game.id) ?? null
    tracker?.stopAllTracking()

    if (process.stdin.isTTY) {
      process.stdin.setRawMode(false)
    }

    try {
      const { finalizeGameSession } = await import('../features/game/lib/game-session-utils')
      const result = await finalizeGameSession(
        game.id,
        liveSnapshot ? { activeSeconds: liveSnapshot.activeSeconds } : undefined,
      )
      console.log(
        style.green(`已保存本次游玩记录（有效时长 ${formatDuration(result.elapsedSeconds)}）。`),
      )
      cleanup()
      process.exit(0)
    } catch (error) {
      cleanup()
      console.error(style.red(`结束游戏失败: ${(error as Error).message}`))
      process.exit(1)
    }
  }

  process.stdin.on('keypress', onKeyPress)

  if (tracker && target) {
    tracker.startTrackingGame({
      gameId: game.id,
      mode,
      target,
      launchedPid: activePid,
      startedAtMs: sessionStartedAtMs,
      initialActiveSeconds,
      onTick: (info) => {
        if (finished) return
        elapsed = info.activeSeconds
        isFocused = info.isFocused
        trackActiveWindowOnly = info.trackActiveWindowOnly
        renderTick()
      },
      onAutoStop: (result) => {
        if (finished) {
          return
        }
        finished = true
        pauseTimer()
        tracker.stopAllTracking()
        cleanup()
        console.log(
          style.green(
            `检测到游戏已关闭，已自动保存本次游玩记录（有效时长 ${formatDuration(result.elapsedSeconds)}）。`,
          ),
        )
        process.exit(0)
      },
    })
  }
}

const main = async () => {
  const program = new Command()

  program.name('vnweb').description('vnweb 游戏库命令行管理工具').version(packageInfo.version)

  const listCmd = program.command('list').alias('ls').description('列出游戏或收藏夹资源')

  listCmd
    .command('game')
    .alias('g')
    .description('列出所有游戏（支持位置分页或 -p / -s）')
    .argument('[page]', '页码，默认 1')
    .argument('[size]', '每页条数，默认 20')
    .option('-p, --page <page>', '页码，默认 1')
    .option('-s, --size <size>', '每页条数，默认 20')
    .action(
      async (
        positionalPage?: string,
        positionalSize?: string,
        opts?: { page?: string; size?: string },
      ) => {
        const { page, pageSize } = resolvePagination({
          positionalPage,
          positionalSize,
          optionPage: opts?.page,
          optionSize: opts?.size,
        })
        await listGames(page, pageSize)
      },
    )

  listCmd
    .command('collection')
    .alias('c')
    .description('列出所有收藏夹（支持位置分页或 -p / -s）')
    .argument('[page]', '页码，默认 1')
    .argument('[size]', '每页条数，默认 20')
    .option('-p, --page <page>', '页码，默认 1')
    .option('-s, --size <size>', '每页条数，默认 20')
    .action(
      async (
        positionalPage?: string,
        positionalSize?: string,
        opts?: { page?: string; size?: string },
      ) => {
        const { page, pageSize } = resolvePagination({
          positionalPage,
          positionalSize,
          optionPage: opts?.page,
          optionSize: opts?.size,
        })
        await listCollections(page, pageSize)
      },
    )

  program
    .command('search')
    .alias('f')
    .description('按名称、别名或开发商搜索游戏（末尾可附带 [页码] [条数]）')
    .argument('<args...>', '关键字，末尾可选附加页码与每页条数')
    .option('-p, --page <page>', '页码，默认 1')
    .option('-s, --size <size>', '每页条数，默认 20')
    .action(async (args: string[], opts: { page?: string; size?: string }) => {
      const { query, page, pageSize } = extractTrailingPagination(args, opts)
      await searchGames(query, page, pageSize)
    })

  program
    .command('open')
    .alias('o')
    .description('列出指定收藏夹中的游戏（末尾可附带 [页码] [条数]）')
    .argument('<args...>', '收藏夹名称或 ID，末尾可选附加页码与每页条数')
    .option('-p, --page <page>', '页码，默认 1')
    .option('-s, --size <size>', '每页条数，默认 20')
    .action(async (args: string[], opts: { page?: string; size?: string }) => {
      const { query, page, pageSize } = extractTrailingPagination(args, opts)
      await openCollection(query, page, pageSize)
    })

  program
    .command('start')
    .alias('s')
    .description('启动游戏并进行计时（支持游戏 ID、名称关键字或省略启动最近游玩）')
    .argument('[target...]', '游戏 ID 或名称关键字，省略则启动最近一次的游戏')
    .action(async (targetParts?: string[]) => {
      await startGame(targetParts?.join(' '))
    })

  program.addHelpText(
    'after',
    `
示例:
  vnweb list g                    列出所有游戏（第 1 页，每页 20 条）
  vnweb list g 2                  列出游戏第 2 页（每页 20 条）
  vnweb list g 1 10               列出游戏第 1 页，每页 10 条
  vnweb list g -p 2 -s 10         同上（兼容 -p / -s 参数）
  vnweb list c                    列出所有收藏夹
  vnweb search 白色相簿           搜索游戏
  vnweb search 白色相簿 1 10      搜索游戏，第 1 页，每页 10 条
  vnweb open 我的收藏 1 10        列出收藏夹中第 1 页，每页 10 条
  vnweb start 12                  启动游戏 ID=12
  vnweb s 亚托莉                  按名称匹配启动游戏
  vnweb s                         快速启动最近一次的游戏
`,
  )

  await program.parseAsync(process.argv)
}

main().catch((error) => {
  console.error(style.red(`命令执行失败: ${(error as Error).message}`))
  process.exit(1)
})
