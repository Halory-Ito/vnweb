import { z } from 'zod'

import { pressBinding, sharedBindings } from '@/lib/server/capture-share'

const schema = z.union([
  z.object({ action: z.literal('list') }).strict(),
  z.object({ action: z.literal('press'), index: z.number().int().nonnegative() }).strict(),
])
export async function POST(request: Request) {
  const token = request.headers.get('x-capture-token') ?? ''
  const bindings = sharedBindings(token)
  if (!bindings) return new Response(null, { status: 403 })
  const input = schema.safeParse(await request.json().catch(() => null))
  if (!input.success) return new Response(null, { status: 400 })
  if (input.data.action === 'list')
    return Response.json(bindings, { headers: { 'Cache-Control': 'no-store' } })
  return new Response(null, { status: (await pressBinding(token, input.data.index)) ? 204 : 409 })
}
