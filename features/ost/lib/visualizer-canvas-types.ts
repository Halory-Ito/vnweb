export type CanvasParticle = {
  x: number
  y: number
  r: number
  vx: number
  vy: number
  alpha: number
  colorIdx: number
}

export type FireworkSpark = {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  size: number
  color: string
}

export type RainDrop = {
  x: number
  y: number
  r: number
  vy: number
  wobble: number
  alpha: number
}

export type StarPoint = {
  x: number
  y: number
  size: number
  speed: number
  blink: number
  accent: boolean
}

export type VisualizerCanvasState = {
  particles: CanvasParticle[]
  sparks: FireworkSpark[]
  drops: RainDrop[]
  stars: StarPoint[]
  lastBurstAt: number
  pulse: number
  gearAngle: number
}

export function createCanvasState(width: number, height: number): VisualizerCanvasState {
  const particles: CanvasParticle[] = Array.from({ length: 38 }, (_, i) => ({
    x: (((i * 197.3) % 1000) / 1000) * width,
    y: (((i * 353.7) % 1000) / 1000) * height,
    r: 1.4 + (i % 5) * 0.9,
    vx: ((i % 7) - 3) * 0.14,
    vy: 0.14 + (i % 4) * 0.16,
    alpha: 0.2 + (i % 5) * 0.1,
    colorIdx: i % 4,
  }))

  const drops: RainDrop[] = Array.from({ length: 56 }, (_, i) => ({
    x: (((i * 271.9) % 1000) / 1000) * width,
    y: (((i * 419.3) % 1000) / 1000) * height,
    r: 1.6 + (i % 6) * 1.15,
    vy: 0.18 + (i % 5) * 0.22,
    wobble: (i % 9) * 0.7,
    alpha: 0.25 + (i % 4) * 0.14,
  }))

  const stars: StarPoint[] = Array.from({ length: 130 }, (_, i) => ({
    x: (((i * 157.1) % 1000) / 1000) * width,
    y: (((i * 389.7) % 1000) / 1000) * height,
    size: 0.7 + ((i * 37) % 100) / 48,
    speed: 0.08 + ((i * 53) % 100) / 360,
    blink: (i * 0.91) % (Math.PI * 2),
    accent: i % 9 === 0,
  }))

  return { particles, sparks: [], drops, stars, lastBurstAt: 0, pulse: 0, gearAngle: 0 }
}
