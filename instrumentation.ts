export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return
  if (process.env.NEXT_PHASE === 'phase-production-build') return

  const { applyPendingBackupRestore } = await import('@/lib/server/backup-restore')
  await applyPendingBackupRestore()

  const { registerLocalGameRequestGuard } = await import('@/lib/server/game-launch-security')
  registerLocalGameRequestGuard()

  const { registerIpAccessControlGuard } = await import('@/lib/server/ip-access-control')
  registerIpAccessControlGuard()

  const { ensureRuntimeInitialized } = await import('@/lib/server/bootstrap')
  await ensureRuntimeInitialized()

  const { resumeRunningGameTrackers } = await import('@/lib/server/game-tracker')
  await resumeRunningGameTrackers().catch((error) => {
    console.error('[Instrumentation] Resume game trackers failed:', error)
  })
}
