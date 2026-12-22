import {
  getImmersiveBackground,
  getImmersiveTheme,
  type ImmersiveBackgroundId,
  type ImmersiveThemeId,
} from './immersive-themes'
import {
  drawCadenzaCanvas,
  drawCappellaCanvas,
  drawClassicCanvas,
  drawFumeCanvas,
  drawHanabiCanvas,
  drawLumiereCanvas,
  drawMonetCanvas,
  drawPartitaCanvas,
  drawTiltCanvas,
} from './visualizer-renderers'
import {
  drawCladdaghCanvas,
  drawDioramaCanvas,
  drawPendoloCanvas,
  drawSonnetCanvas,
  drawTemperaCanvas,
} from './visualizer-renderers-art'
import {
  drawCommonBgCanvas,
  drawLatentBgCanvas,
  drawNomandBgCanvas,
  drawSoraBgCanvas,
} from './visualizer-renderers-bg'
import {
  drawMachiCanvas,
  drawMetaphorCanvas,
  drawNebbiaCanvas,
  drawTuneCanvas,
} from './visualizer-renderers-scene'

import type { VisualizerCanvasState } from './visualizer-canvas-types'

export function drawVisualizerFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  phase: number,
  state: VisualizerCanvasState,
  theme: ImmersiveThemeId,
  background: ImmersiveBackgroundId,
  activeIndex: number,
  isPlaying: boolean,
  isDark: boolean,
) {
  const themeMeta = getImmersiveTheme(theme)
  const palette = themeMeta.palette

  if (!themeMeta.selfBackground && background !== 'auto' && background !== 'monet-bg') {
    const bgPalette = getImmersiveBackground(background).palette
    if (background === 'common') drawCommonBgCanvas(ctx, width, height, phase, bgPalette)
    else if (background === 'latent')
      drawLatentBgCanvas(ctx, width, height, phase, bgPalette, isPlaying)
    else if (background === 'sora')
      drawSoraBgCanvas(ctx, width, height, phase, state, bgPalette, isPlaying)
    else if (background === 'nomand') drawNomandBgCanvas(ctx, width, height, phase, bgPalette)
    return
  }

  switch (theme) {
    case 'monet':
      drawMonetCanvas(ctx, width, height, phase, palette, isPlaying)
      break
    case 'lumiere':
      drawLumiereCanvas(ctx, width, height, phase, state, palette)
      break
    case 'fume':
      drawFumeCanvas(ctx, width, height, phase, state, palette)
      break
    case 'partita':
      drawPartitaCanvas(ctx, width, height, phase, palette)
      break
    case 'hanabi':
      drawHanabiCanvas(ctx, width, height, phase, state, palette, isPlaying)
      break
    case 'classic':
      drawClassicCanvas(ctx, width, height, phase, state, palette)
      break
    case 'cadenza':
      drawCadenzaCanvas(ctx, width, height, phase, state, palette)
      break
    case 'tilt':
      drawTiltCanvas(ctx, width, height, phase, palette)
      break
    case 'cappella':
      drawCappellaCanvas(ctx, width, height, phase, state, palette)
      break
    case 'sonnet':
      drawSonnetCanvas(ctx, width, height, phase, palette)
      break
    case 'tempera':
      drawTemperaCanvas(ctx, width, height, phase, palette)
      break
    case 'claddagh':
      drawCladdaghCanvas(ctx, width, height, phase, palette, isPlaying)
      break
    case 'pendolo':
      drawPendoloCanvas(ctx, width, height, phase, state, activeIndex, palette, isPlaying)
      break
    case 'diorama':
      drawDioramaCanvas(ctx, width, height, phase, state, palette)
      break
    case 'tune':
      drawTuneCanvas(ctx, width, height, phase, palette, isPlaying, isDark)
      break
    case 'machi':
      drawMachiCanvas(ctx, width, height, phase, state, palette, isPlaying)
      break
    case 'nebbia':
      drawNebbiaCanvas(ctx, width, height, phase, state, palette, isPlaying)
      break
    case 'metaphor':
      drawMetaphorCanvas(ctx, width, height, phase, palette, isDark)
      break
    default:
      ctx.clearRect(0, 0, width, height)
  }
}
