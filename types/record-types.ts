export type RecordDayGame = {
  gameId: number
  title: string
  cover: string
  seconds: number
  recordCount: number
}

export type RecordActivityGame = {
  title: string
  originalTitle: string
  cover: string
  bg: string
  status: number | null
}

export type RecordActivity = {
  games: Record<number, RecordActivityGame>
  sessions: Array<{
    id: number
    gameId: number
    playDate: string | null
    endedAt: string | null
    durationSeconds: number | null
  }>
  statusChanges: Array<{
    id: number
    gameId: number
    changedAt: string
    previousStatus: number | null
    status: number
    previousName: string | null
    statusName: string | null
  }>
  additions: Array<{ gameId: number; addedAt: string }>
}

export type RecordPlayHeatmapDay = {
  date: string
  seconds: number
  hours: number
}

export type RecordPlayHeatmap = {
  startDate: string
  endDate: string
  days: RecordPlayHeatmapDay[]
  totalSeconds: number
  totalHours: number
  activeDays: number
}

export type RecordHeatmapPeriod = {
  year: number
  months: number[]
}

export type RecordHeatmapPeriods = {
  periods: RecordHeatmapPeriod[]
  latest: { year: number; month: number } | null
}

export type RecordPlayHeatmapMonth = {
  year: number
  month: number
  days: RecordPlayHeatmapDay[]
  totalSeconds: number
  totalHours: number
  activeDays: number
}

export type RecordPlayHeatmapYear = {
  year: number
  totalSeconds: number
  days: RecordPlayHeatmapDay[]
}

export type RecordOverviewStats = {
  totalGames: number
  totalPlayTime: number
  totalDays: number
  totalPlayCount: number
  totalCharacters: number
  totalOsts: number
  totalPvs: number
  totalQuotes: number
  sessionDurationDistribution: Array<{
    label: string
    count: number
  }>
  hourlyTimeDistribution: Array<{
    label: string
    hours: number
  }>
  peakHourLabel: string
  playTimeRank: Array<{
    id: string
    cover: string
    title: string
    stat: number
  }>
  ratingRank: Array<{
    id: string
    cover: string
    title: string
    stat: number
  }>
}
