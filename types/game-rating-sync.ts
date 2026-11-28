import type { GameStatusSyncProvider } from './game-status-sync'

export type GameRatingSyncProvider = GameStatusSyncProvider

export type GameRatingSyncResult = {
  provider: GameRatingSyncProvider
  success: boolean
  error?: string
}

export type GameRatingSyncAvailability = {
  provider: GameRatingSyncProvider
  linked: boolean
  accountBound: boolean
  pushedRating?: number
  pushedAt?: string
}
