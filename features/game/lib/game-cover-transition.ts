export const GAME_COVER_SPRING_TRANSITION = {
  type: 'spring',
  stiffness: 320,
  damping: 30,
} as const

export type GameCoverTransitionState = {
  gameId: string
  layoutId: string
  cover: string
  title: string
  borderRadius: number
}

let activeTransition: GameCoverTransitionState | null = null

export function getGameCoverLayoutId(gameId: string | number, scope?: string) {
  const normalizedId = String(gameId)
  return scope ? `game-cover-${scope}-${normalizedId}` : `game-cover-${normalizedId}`
}

export function markGameCoverTransition(state: GameCoverTransitionState) {
  activeTransition = state
}

export function clearGameCoverTransition() {
  activeTransition = null
}

export function getActiveGameCoverTransition(
  gameId?: string | number | null,
): GameCoverTransitionState | null {
  if (!activeTransition || gameId === undefined || gameId === null) {
    return null
  }
  return activeTransition.gameId === String(gameId) ? activeTransition : null
}
