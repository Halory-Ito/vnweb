import { useQuery } from '@tanstack/react-query'
import { useAtom, useAtomValue } from 'jotai'
import { atomWithStorage } from 'jotai/utils'
import { useEffect, useMemo, useState } from 'react'

import { showNsfwAtom } from '@/atom/global'
import { gameLibraryCardsQuery } from '@/lib/game-library-queries'

import type { GameCardListItem } from '@/types/game'
export const tiers = [
  ['夯', '#ff8986'],
  ['顶级', '#ffb67d'],
  ['人上人', '#ffe08b'],
  ['NPC', '#a5dfbc'],
  ['拉完了', '#9fc7fa'],
] as const
type Tier = (typeof tiers)[number][0]
type Ratings = Record<string, Tier>
export type Placement = { anchor?: string }
const orderAtom = atomWithStorage<string[]>('record-tier-order-v1', [])
const ratingsAtom = atomWithStorage<Ratings>('record-game-tiers-v1', {})
const poolAtom = atomWithStorage<string[] | null>('record-tier-pool-v1', null)

export function useGameTiers() {
  const query = useQuery(gameLibraryCardsQuery(useAtomValue(showNsfwAtom)))
  const [ratings, setRatings] = useAtom(ratingsAtom)
  const [order, setOrder] = useAtom(orderAtom)
  const [previous, setPrevious] = useState<{ ratings: Ratings; order: string[] }>()
  const [rating, setRating] = useState('all')
  const [status, setStatus] = useState('all')
  const [selected, select] = useState<string>()
  const [dragged, drag] = useState<string>()
  const [pool, setPool] = useAtom(poolAtom)
  // atomWithStorage 在挂载时才读取本地名单，游戏库命中缓存时也要等它恢复。
  const [poolReady, setPoolReady] = useState(false)
  useEffect(() => {
    setPoolReady(true)
  }, [])
  const games = useMemo(() => {
    const library = query.data ?? []
    if (!pool) return library
    const ids = new Set(pool)
    return library.filter((game) => ids.has(game.id))
  }, [query.data, pool])
  function applyPool(ids: string[] | null) {
    setPool(ids)
    setPrevious(undefined)
    setRating('all')
    setStatus('all')
  }
  const active = selected ? games.find((game) => game.id === selected) : undefined
  const { board, remaining } = useMemo(() => {
    const board = tiers.map(([name, color]) => ({ name, color, games: [] as GameCardListItem[] }))
    const buckets = new Map(board.map((row) => [row.name, row.games]))
    const remaining: GameCardListItem[] = []
    for (const game of games) {
      const bucket = buckets.get(ratings[game.id]) ?? remaining
      bucket.push(game)
    }
    const positions = new Map(order.map((id, i) => [id, i]))
    for (const row of board) {
      row.games.sort(
        (a, b) => (positions.get(a.id) ?? order.length) - (positions.get(b.id) ?? order.length),
      )
    }
    return { board, remaining }
  }, [games, ratings, order])
  const [destination, setDestination] = useState<{ tier: Tier; anchor?: string }>()
  function preview(tier?: Tier, anchor?: string) {
    setDestination((old) =>
      old?.tier === tier && old?.anchor === anchor ? old : tier ? { tier, anchor } : undefined,
    )
  }
  const liveBoard = useMemo(() => {
    if (!destination || !dragged || destination.anchor === dragged) return board
    const card = games.find((game) => game.id === dragged)
    if (!card) return board
    return board.map((row) => {
      if (row.name !== destination.tier && row.name !== ratings[dragged]) return row
      const items = row.games.filter((game) => game.id !== dragged)
      if (row.name === destination.tier) {
        const at = items.findIndex((game) => game.id === destination.anchor)
        items.splice(at < 0 ? items.length : at, 0, card)
      }
      return { ...row, games: items }
    })
  }, [board, destination, dragged, games, ratings])
  const matches = useMemo(() => {
    if (rating === 'all' && status === 'all') return remaining
    return remaining.filter(
      (game) =>
        (rating === 'all' || game.rating > 0 === (rating === 'rated')) &&
        (status === 'all' || String(game.status) === status),
    )
  }, [remaining, rating, status])
  function rate(id: string, tier?: Tier, placement?: Placement) {
    drag(undefined)
    select(undefined)
    if (placement?.anchor === id || (ratings[id] === tier && (!tier || !placement))) return
    const ids = new Set(order)
    for (const game of query.data ?? []) if (ratings[game.id]) ids.add(game.id)
    ids.delete(id)
    const nextOrder = [...ids]
    if (tier) {
      const index = placement?.anchor ? nextOrder.indexOf(placement.anchor) : -1
      nextOrder.splice(index < 0 ? nextOrder.length : index, 0, id)
      if (ratings[id] === tier) {
        const current = board.find((row) => row.name === tier)!.games
        const visible = new Set(current.map((game) => game.id))
        if (nextOrder.filter((key) => visible.has(key)).every((key, i) => current[i].id === key))
          return
      }
    }
    const next = { ...ratings }
    if (tier) next[id] = tier
    else delete next[id]
    setPrevious({ ratings, order })
    setOrder(nextOrder)
    setRatings(next)
  }
  function undo() {
    if (previous) {
      setRatings(previous.ratings)
      setOrder(previous.order)
    }
    setPrevious(undefined)
  }
  return {
    pool: pool === null ? null : games,
    pickerPending: !poolReady || query.isPending || query.isPlaceholderData,
    applyPool,
    filters: {
      rating,
      setRating,
      status,
      setStatus,
      count: Number(rating !== 'all') + Number(status !== 'all'),
    },
    query,
    rows: board,
    preview,
    board: liveBoard,
    matches,
    remaining,
    active,
    select,
    dragged,
    drag,
    rate,
    ratings,
    undo,
    canUndo: !!previous,
  }
}
