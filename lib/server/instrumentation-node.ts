export async function registerNode() {
  const { applyPendingBackupRestore } = await import('@/lib/server/backup-restore')
  await applyPendingBackupRestore()

  const [gameSecurity, ipAccess, bootstrap] = await Promise.all([
    import('@/lib/server/game-launch-security'),
    import('@/lib/server/ip-access-control'),
    import('@/lib/server/bootstrap'),
  ])
  gameSecurity.registerLocalGameRequestGuard()
  ipAccess.registerIpAccessControlGuard()
  await bootstrap.ensureRuntimeInitialized()

  setImmediate(() => {
    void import('@/lib/server/game-tracker')
      .then(({ resumeRunningGameTrackers }) => resumeRunningGameTrackers())
      .catch((error) => console.error('[Instrumentation] Resume game trackers failed:', error))

    void import('@/lib/server/netease-sdk-manager')
      .then(({ resumeNeteaseSdk }) => resumeNeteaseSdk())
      .catch((error) => console.warn('[netease-sdk] 自动启动失败', error))
  })

  // Desktop shutdown kills the child process, so flush after giving initial requests time to load modules.
  if (process.env.NODE_COMPILE_CACHE) {
    setTimeout(() => {
      void import('node:module')
        .then((mod) => (mod as { flushCompileCache?: () => void }).flushCompileCache?.())
        .catch((error) => console.warn('[Instrumentation] Compile cache flush failed:', error))
    }, 10_000).unref()
  }
}
