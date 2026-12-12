import { NextRequest, NextResponse } from 'next/server'

import { loadGuideEndings } from '@/lib/server/guide-details'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ routeId: string }> },
) {
  const { routeId } = await params

  if (!routeId) {
    return NextResponse.json({ error: 'Missing routeId' }, { status: 400 })
  }

  try {
    const groups = await loadGuideEndings({ routeId: Number(routeId) })
    return NextResponse.json(
      (groups.get(Number(routeId)) ?? []).map((ending) => ({
        id: String(ending.id),
        name: ending.name,
        type: ending.type,
        cover: ending.cover,
        finished: ending.finished,
        requirements: ending.requirements || undefined,
        steps: ending.steps,
      })),
    )
  } catch (error) {
    console.error('Fetch endings error:', error)
    return NextResponse.json({ error: 'Failed to fetch endings' }, { status: 500 })
  }
}
