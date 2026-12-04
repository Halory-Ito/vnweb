export type GameSteamAchievement = {
  id: string
  title: string
  description: string
  iconUrl: string
  hidden: boolean
  unlocked: boolean | null
  unlockedAt: number | null
  globalUnlockRate: number | null
}

export type GameSteamAchievements = {
  appId: number
  items: GameSteamAchievement[]
  detailsStatus: 'available' | 'missing-key' | 'unavailable'
  globalRatesAvailable: boolean
  progress:
    | { status: 'available'; unlocked: number; total: number | null }
    | { status: 'missing-key' | 'missing-account' | 'unavailable' }
}
