const gameSaveLocks = globalThis as typeof globalThis & { __vnwebGameSaveLocks?: Set<number> }

export function tryLockGameSave(gameId: number) {
  const locks = (gameSaveLocks.__vnwebGameSaveLocks ??= new Set())
  if (locks.has(gameId)) return null
  locks.add(gameId)
  return () => {
    locks.delete(gameId)
  }
}
