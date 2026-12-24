export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    if (process.env.NEXT_PHASE === 'phase-production-build') return

    const { registerNode } = await import('@/lib/server/instrumentation-node')
    await registerNode()
  }
}
