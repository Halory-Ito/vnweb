import type { PendingGame } from './scan-import'

// Keep provider payloads server-side. Only one-use identifiers leave this process.
const state = globalThis as typeof globalThis & {
  __VNWEB_PENDING_GAMES__?: Map<string, PendingGame>
}
const pending = (state.__VNWEB_PENDING_GAMES__ ??= new Map<string, PendingGame>())

export function publishPreview(games: Map<string, PendingGame>) {
  if (!games.size) return
  for (const [id, game] of games) pending.set(id, game)
  const ids = [...games.keys()]
  setTimeout(() => discardPreview(ids), 60 * 60 * 1000).unref()
}

export function takePreview(ids: string[]) {
  const games: PendingGame[] = []
  for (const id of ids) {
    const game = pending.get(id)
    if (!game) return null
    games.push(game)
  }
  discardPreview(ids)
  return games
}

export function discardPreview(ids: string[]) {
  for (const id of ids) pending.delete(id)
}
