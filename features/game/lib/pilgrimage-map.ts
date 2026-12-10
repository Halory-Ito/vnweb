export const TILE_SIZE = 256
export const MIN_MAP_ZOOM = 0
export const MAX_MAP_ZOOM = 19
export const POINT_MAP_ZOOM = 17

export type MapPosition = { x: number; y: number }
export type MapSize = { width: number; height: number }
export type MapView = { center: MapPosition; zoom: number }

const MAX_MERCATOR_LATITUDE = 85.05112878

function wrapLongitude(x: number) {
  return ((x % 1) + 1) % 1
}

export function projectMapPoint([latitude, longitude]: readonly [number, number]): MapPosition {
  const clampedLatitude = Math.max(
    -MAX_MERCATOR_LATITUDE,
    Math.min(MAX_MERCATOR_LATITUDE, latitude),
  )
  const radians = (clampedLatitude * Math.PI) / 180
  return {
    x: wrapLongitude((longitude + 180) / 360),
    y: Math.max(0, Math.min(1, (1 - Math.asinh(Math.tan(radians)) / Math.PI) / 2)),
  }
}

export function fitMapPoints(points: readonly MapPosition[], size: MapSize): MapView | null {
  if (!points.length || !size.width || !size.height) return null

  const longitudes = points.map((point) => point.x).sort((left, right) => left - right)
  let start = longitudes[0]
  let largestGap = 1 - (longitudes[longitudes.length - 1] - start)
  // Exclude the largest empty longitude arc so points near ±180° fit together.
  for (let index = 1; index < longitudes.length; index++) {
    const gap = longitudes[index] - longitudes[index - 1]
    if (gap > largestGap) {
      start = longitudes[index]
      largestGap = gap
    }
  }

  let top = 1
  let bottom = 0
  for (const { y } of points) {
    top = Math.min(top, y)
    bottom = Math.max(bottom, y)
  }

  const width = Math.max(size.width - 88, size.width / 2)
  const height = Math.max(size.height - 88, size.height / 2)
  const longitudeSpan = 1 - largestGap
  const scale = Math.min(width / longitudeSpan, height / (bottom - top))

  return {
    center: { x: wrapLongitude(start + longitudeSpan / 2), y: (top + bottom) / 2 },
    zoom: Math.max(
      MIN_MAP_ZOOM,
      Math.min(POINT_MAP_ZOOM, Math.floor(Math.log2(scale / TILE_SIZE))),
    ),
  }
}

export function moveMapView(view: MapView, x: number, y: number): MapView {
  const worldSize = TILE_SIZE * 2 ** view.zoom
  return {
    zoom: view.zoom,
    center: {
      x: wrapLongitude(view.center.x + x / worldSize),
      y: Math.max(0, Math.min(1, view.center.y + y / worldSize)),
    },
  }
}

export function zoomMapView(view: MapView, delta: number, offset?: MapPosition): MapView {
  const zoom = Math.min(MAX_MAP_ZOOM, Math.max(MIN_MAP_ZOOM, view.zoom + delta))
  if (zoom === view.zoom) return view
  if (!offset) return { ...view, zoom }

  const shift = 1 - 2 ** (view.zoom - zoom)
  const { center } = moveMapView(view, offset.x * shift, offset.y * shift)
  return { center, zoom }
}

export function getMapPointPosition(position: MapPosition, view: MapView, size: MapSize) {
  const worldSize = TILE_SIZE * 2 ** view.zoom
  const longitudeOffset = wrapLongitude(position.x - view.center.x + 0.5) - 0.5
  return {
    left: size.width / 2 + longitudeOffset * worldSize,
    top: size.height / 2 + (position.y - view.center.y) * worldSize,
  }
}

export function getVisibleMapTiles(view: MapView, size: MapSize) {
  const columns = 2 ** view.zoom
  const worldSize = TILE_SIZE * columns
  const left = Math.round(view.center.x * worldSize - size.width / 2)
  const top = Math.round(view.center.y * worldSize - size.height / 2)
  const firstColumn = Math.floor(left / TILE_SIZE)
  const endColumn = Math.ceil((left + size.width) / TILE_SIZE)
  const firstRow = Math.max(0, Math.floor(top / TILE_SIZE))
  const endRow = Math.min(columns, Math.ceil((top + size.height) / TILE_SIZE))
  const tiles = []

  for (let row = firstRow; row < endRow; row++) {
    for (let column = firstColumn; column < endColumn; column++) {
      const x = ((column % columns) + columns) % columns
      tiles.push({
        key: `${view.zoom}/${column}/${row}`,
        path: `${view.zoom}/${x}/${row}.png`,
        left: column * TILE_SIZE - left,
        top: row * TILE_SIZE - top,
      })
    }
  }
  return tiles
}
