import { NextRequest } from 'next/server'
// Run with node --import tsx scripts/benchmark-pages.ts
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { performance } from 'node:perf_hooks'

async function main() {
  process.env.VNWEB_DB_URL = 'file::memory:'
  const { databaseUrl } = await import('../lib/server/database-config.mjs')
  assert.equal(databaseUrl, 'file::memory:')
  const { db } = await import('../lib/drizzle')
  const client = db.$client
  for (const file of readdirSync('drizzle')
    .filter((f) => f.endsWith('.sql'))
    .sort()) {
    for (const sql of readFileSync('drizzle/' + file, 'utf8').split('--> statement-breakpoint')) {
      if (sql.trim()) await client.execute(sql)
    }
  }
  const series = (n: number) =>
    'WITH RECURSIVE nums(n) AS (VALUES(1) UNION ALL SELECT n+1 FROM nums WHERE n<' + n + ') '
  const columns = (await client.execute('pragma table_info(game_info)')).rows.filter(
    (r) => r.notnull && !r.pk && r.dflt_value === null,
  )
  const names = columns.map((r) => r.name).join(',')
  const values = columns
    .map((r) => (r.name === 'name' ? "'game-'||n" : r.name === 'nsfw' ? '0' : "''"))
    .join(',')
  await client.execute(
    series(100) + 'insert into game_info(' + names + ') select ' + values + ' from nums',
  )
  await client.execute(
    series(100) + 'insert into game_play(gameId,totalPlayTime,status) select n,3600,3 from nums',
  )
  await client.execute(
    series(100) + "insert into game_guide(gameId,name) select n,'guide' from nums",
  )
  await client.execute(
    series(500) + "insert into guide_route(guideId,name) select 1+(n-1)/5,'route' from nums",
  )
  await client.execute(
    series(1500) + "insert into guide_ending(routeId,name) select 1+(n-1)/3,'ending' from nums",
  )
  await client.execute(
    series(15000) +
      "insert into guide_step(endingId,content,finished) select 1+(n-1)/10,'step',n%2 from nums",
  )
  await client.execute(
    series(50000) +
      "insert into game_record(gameId,playDate,playTime) select 1+n%100,strftime('%Y-%m-%dT%H:%M:%fZ','2022-01-01','+'||n||' hours'),3600 from nums",
  )
  await client.execute(series(5000) + "insert into cg(gameId,url) select 1+n%100,'image' from nums")
  await client.execute(
    series(1000) +
      "insert into character(gameId,vndbId,name) select 1+n%100,'v'||n,'name' from nums",
  )
  await client.execute(
    "insert into game_ost_songs(gameId,ostId,name,url,lyricsText) values(1,1,'test','audio','lyrics')",
  )
  const { GET: guides } = await import('../app/api/guide/list/route')
  const { GET: dashboard } = await import('../app/api/record/dashboard/route')
  const { GET: cgs } = await import('../app/api/cg/folders/route')
  const { GET: characters } = await import('../app/api/character/folders/route')
  const { GET: songs } = await import('../app/api/ost/songs/route')
  const { loadGuideEndings } = await import('../lib/server/guide-details')
  const { latestGameRuns } = await import('../lib/server/latest-game-runs')
  const { buildLatestTimerEndAtMap } = await import('../lib/server/game-last-run')
  const request = (params = '') => new NextRequest('http://localhost/?' + params)
  async function measure<T>(label: string, run: () => Promise<T>) {
    const times: number[] = []
    let value = await run()
    for (let i = 0; i < 5; i++) {
      const start = performance.now()
      value = await run()
      times.push(performance.now() - start)
    }
    console.log(label, 'median', times.sort((a, b) => a - b)[2].toFixed(1), 'ms')
    return value
  }
  const list = await measure('100 guides', async () => (await guides(request())).json())
  assert.equal(list.length, 100)
  assert.equal(list[0].totalSteps, 150)
  assert.equal(list[0].percentage, 50)
  const routes = await loadGuideEndings({ guideId: 1 })
  assert.equal(routes.size, 5)
  assert.equal(routes.get(1)?.[0].steps.length, 10)
  const stats = await measure('dashboard 50k records', async () =>
    (await dashboard(request())).json(),
  )
  assert.equal(stats.data.gameCount, 100)
  assert.equal(stats.data.completedCount, 100)
  assert.equal(
    stats.data.days.reduce((s: number, d: { seconds: number }) => s + d.seconds, 0),
    50000 * 3600,
  )
  for (const handler of [cgs, characters]) {
    const all = (await (await handler(request())).json()).data
    const paged = (await (await handler(request('page=2&pageSize=12'))).json()).data
    assert.equal(paged.total, 100)
    assert.deepEqual(paged.items, all.items.slice(12, 24))
  }
  const compact = (await (await songs(request('ostId=1&compact=1'))).json()).data
  assert.equal(compact.items[0].lyricsText, '')
  assert.equal(compact.items[0].hasInlineLyrics, true)
  assert.equal(await (await songs(request('lyricId=1'))).text(), 'lyrics')
  const old = await measure('latest runs original', async () =>
    buildLatestTimerEndAtMap(
      (await client.execute('select gameId,playDate,playTime from game_record'))
        .rows as unknown as Parameters<typeof buildLatestTimerEndAtMap>[0],
    ),
  )
  const latest = await measure('latest runs aggregate', latestGameRuns)
  assert.deepEqual(latest, old)
  const { GET: timeline } = await import('../app/api/record/timeline/route')
  const { GET: month } = await import('../app/api/record/month-report/route')
  const { GET: year } = await import('../app/api/record/year-report/route')
  const { GET: overview } = await import('../app/api/record/overview/stats/route')
  const { reportSummary } = await import('../features/record/lib/report-summary')
  for (const range of ['month', 'year']) {
    const period = (await (await timeline(request('range=' + range))).json()).data
    const report = (await (await (range === 'year' ? year : month)(request('offset=0'))).json())
      .data
    const summary = reportSummary(report)
    assert.ok(summary)
    for (const [key, value] of Object.entries(summary))
      assert.equal(value, period[key], range + ' ' + key)
  }
  const totals = (await (await overview()).json()).data
  assert.equal(totals.totalCharacters, 1000)
  assert.equal(totals.totalGames, 100)
  assert.equal(totals.totalDays, stats.data.days.length)
  assert.equal(totals.sessionDurationDistribution[2].count, 50000)
  const plan = await client.execute(
    "explain query plan select * from game_record where playDate>='2026-01-01' and playDate<'2026-02-01'",
  )
  assert.match(String(plan.rows[0].detail), /game_record_playDate_idx/)
  await client.execute(
    "insert into game_record(gameId,playDate,playTime) values(1,'2020-01-01T17:00:00.000Z',123),(2,'2020-01-01 00:00:00',456)",
  )
  await client.execute('insert into game_play(gameId,totalPlayTime,status) values(1,3600,3)')
  const repeated = (await (await dashboard(request())).json()).data
  assert.equal(repeated.gameCount, 100)
  assert.equal(repeated.totalPlayTime, 360000)
  const days = (await (await dashboard(request())).json()).data.days
  const { default: dayjs } = await import('dayjs')
  const key = dayjs('2020-01-01T17:00:00.000Z').format('YYYY-MM-DD')
  const seconds = days.find((day: { date: string }) => day.date === key).seconds
  assert.equal(seconds, key === '2020-01-01' ? 579 : 123)
  await client.execute("insert into collection(name) values('favorites')")
  await client.execute('insert into collection_game(collectionId,gameId) values(1,1)')
  const { addCollectionGames } = await import('../lib/server/add-collection-games')
  const result = await addCollectionGames(
    1,
    Array.from({ length: 450 }, (_, i) => i + 1),
  )
  assert.equal(result?.successCount, 100)
  client.close()
  console.log('Checks passed')
}
main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
