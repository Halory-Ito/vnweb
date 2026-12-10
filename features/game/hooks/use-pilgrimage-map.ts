import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react'

import {
  fitMapPoints,
  getMapPointPosition,
  getVisibleMapTiles,
  MAX_MAP_ZOOM,
  MIN_MAP_ZOOM,
  moveMapView,
  POINT_MAP_ZOOM,
  projectMapPoint,
  zoomMapView,
  type MapSize,
  type MapView,
} from '../lib/pilgrimage-map'

import type { GamePilgrimagePoint } from '@/types/game'

type MapDrag = { view: MapView; pointerId: number; x: number; y: number }

const WHEEL_ZOOM_INTERVAL_MS = 80
const ARROW_OFFSETS = {
  ArrowLeft: [-72, 0],
  ArrowRight: [72, 0],
  ArrowUp: [0, -72],
  ArrowDown: [0, 72],
} as const

export function usePilgrimageMap(points: readonly GamePilgrimagePoint[]) {
  const mapRef = useRef<HTMLDivElement>(null)
  const viewportRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<MapDrag | null>(null)
  const [size, setSize] = useState<MapSize>({ width: 0, height: 0 })
  const [manualView, setManualView] = useState<MapView | null>(null)
  const [selectedId, setSelectedId] = useState<string>()

  useEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setSize({ width, height })
    })
    observer.observe(viewport)
    return () => observer.disconnect()
  }, [])

  const projected = useMemo(
    () =>
      points.flatMap((point) =>
        point.coordinates ? [{ point, position: projectMapPoint(point.coordinates) }] : [],
      ),
    [points],
  )
  const fitted = useMemo(
    () =>
      fitMapPoints(
        projected.map(({ position }) => position),
        size,
      ),
    [projected, size],
  )

  useEffect(() => {
    const map = mapRef.current
    const viewport = viewportRef.current
    if (!map || !viewport || !fitted) return

    let lastZoomAt = -Infinity
    const handleWheel = (event: WheelEvent) => {
      if (event.deltaY === 0) return
      event.preventDefault()
      if (dragRef.current || event.timeStamp - lastZoomAt < WHEEL_ZOOM_INTERVAL_MS) return
      lastZoomAt = event.timeStamp

      const rect = viewport.getBoundingClientRect()
      const offset = {
        x: event.clientX - rect.left - rect.width / 2,
        y: event.clientY - rect.top - rect.height / 2,
      }
      setManualView((current) => {
        const active = current ?? fitted
        const zoomed = zoomMapView(active, -Math.sign(event.deltaY), offset)
        return zoomed === active ? current : zoomed
      })
    }

    map.addEventListener('wheel', handleWheel, { passive: false })
    return () => map.removeEventListener('wheel', handleWheel)
  }, [fitted])

  const view = manualView ?? fitted
  const tiles = view ? getVisibleMapTiles(view, size) : []
  const markers = view
    ? projected.flatMap(({ point, position }) => {
        const { left, top } = getMapPointPosition(position, view, size)
        return left >= 0 && left <= size.width && top >= 0 && top <= size.height
          ? [{ point, left, top }]
          : []
      })
    : []

  const focusPoint = useCallback(
    (id: string, fromList = false) => {
      const target = projected.find(({ point }) => point.id === id)
      if (!target) return

      setSelectedId(id)
      setManualView((current) => ({
        center: target.position,
        zoom: Math.max(POINT_MAP_ZOOM, current?.zoom ?? MIN_MAP_ZOOM),
      }))
      if (fromList) {
        viewportRef.current?.scrollIntoView({ block: 'nearest' })
        viewportRef.current?.focus({ preventScroll: true })
      }
    },
    [projected],
  )

  function resetView() {
    setManualView(null)
    setSelectedId(undefined)
  }

  function zoomBy(delta: number) {
    if (!view) return
    setManualView((current) => zoomMapView(current ?? view, delta))
  }

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (
      !view ||
      event.button !== 0 ||
      !event.isPrimary ||
      (event.target as Element).closest('button')
    )
      return

    dragRef.current = { view, pointerId: event.pointerId, x: event.clientX, y: event.clientY }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current
    if (drag?.pointerId !== event.pointerId) return
    setManualView(moveMapView(drag.view, drag.x - event.clientX, drag.y - event.clientY))
  }

  function finishDrag(event: PointerEvent<HTMLDivElement>) {
    if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null
  }

  function moveWithKeyboard(event: KeyboardEvent<HTMLDivElement>) {
    if (!view || event.target !== event.currentTarget) return
    if (!Object.hasOwn(ARROW_OFFSETS, event.key)) return

    const [x, y] = ARROW_OFFSETS[event.key as keyof typeof ARROW_OFFSETS]
    event.preventDefault()
    setManualView((current) => moveMapView(current ?? view, x, y))
  }

  return {
    mapRef,
    viewportRef,
    tiles,
    markers,
    selectedPoint: points.find(({ id }) => id === selectedId),
    canZoomIn: view !== null && view.zoom < MAX_MAP_ZOOM,
    canZoomOut: view !== null && view.zoom > MIN_MAP_ZOOM,
    focusPoint,
    resetView,
    zoomBy,
    startDrag,
    moveDrag,
    finishDrag,
    moveWithKeyboard,
  }
}
