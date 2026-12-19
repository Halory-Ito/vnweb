import { and, eq, inArray } from 'drizzle-orm'

import { GameInfoTable as game, GameIdMapTable as map } from '@/db/schema'
import { db } from '@/lib/drizzle'
import { checkGameLookup } from '@/lib/server/platform-visibility'
import { VNDBClient } from '@/lib/vndb-client'

type Picture = { url: string; sexual: number; violence: number }
type Cover = {
  id: string
  image?: Picture | null
  screenshots?: (Picture & { dims: [number, number] })[]
}

function safeUrl(image?: Picture | null, allowAdult = false) {
  return image &&
    (allowAdult || (image.sexual < 0.5 && image.violence < 0.5)) &&
    image.url.startsWith('https://t.vndb.org/')
    ? image.url
    : null
}

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams
  const allowAdult = params.get('nsfw') === '1'
  const ids = [
    ...new Set((params.get('ids') ?? '').split(',').filter((id) => /^v\d{1,10}$/.test(id))),
  ].slice(0, 6)
  if (!ids.length) return Response.json([])
  if (params.get('remote') !== '1') {
    const rows = await db
      .select({
        id: map.externalId,
        gameId: game.id,
        cover: game.cover,
        bg: game.bg,
        original: game.name,
      })
      .from(map)
      .innerJoin(game, eq(game.id, map.gameId))
      .where(
        and(
          eq(map.provider, 'vndb'),
          inArray(map.externalId, ids),
          allowAdult ? undefined : eq(game.nsfw, 0),
        ),
      )
    return Response.json(rows)
  }
  const denied = await checkGameLookup(req, 'vndb')
  if (denied) return denied
  try {
    const filters = ids.map((id) => ['id', '=', id])
    const { data } = await VNDBClient.request<{ results: Cover[] }>({
      method: 'POST',
      url: '/vn',
      timeout: 7000,
      data: {
        filters: ids.length === 1 ? filters[0] : ['or', ...filters],
        fields: 'image.url,image.sexual,image.violence,screenshots{url,sexual,violence,dims}',
        results: ids.length,
      },
    })
    return Response.json(
      data.results.map(({ id, image, screenshots }) => {
        const landscape = screenshots
          ?.filter((shot) => safeUrl(shot) && shot.dims[0] > shot.dims[1])
          .sort((a, b) => b.dims[0] - a.dims[0])[0]
        return { id, cover: safeUrl(image, allowAdult), bg: landscape?.url ?? null }
      }),
    )
  } catch {
    return Response.json({ error: '封面暂不可用' }, { status: 502 })
  }
}
