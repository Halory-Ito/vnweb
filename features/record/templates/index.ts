export { ClassicTemplate } from './classic-template'
export { EditorialTemplate } from './editorial-template'
export { GamingTemplate } from './gaming-template'
export { MinimalTemplate } from './minimal-template'
export { ModernTemplate } from './modern-template'
export { PolaroidTemplate } from './polaroid-template'
export {
  POSTER_ASPECT_RATIOS,
  type PosterAspectRatio,
  type TemplateData,
  type TemplateGameEntry,
  type TemplateProps,
} from './template-utils'
export {
  DEFAULT_TEMPLATE_STYLE_OPTIONS,
  TEMPLATE_STYLE_FIELDS,
  type TemplateStyleKey,
  type TemplateStyleOptionsMap,
} from './template-options'

import { ClassicTemplate } from './classic-template'
import { EditorialTemplate } from './editorial-template'
import { GamingTemplate } from './gaming-template'
import { MinimalTemplate } from './minimal-template'
import { ModernTemplate } from './modern-template'
import { PolaroidTemplate } from './polaroid-template'

export const TEMPLATES = {
  classic: ClassicTemplate,
  modern: ModernTemplate,
  minimal: MinimalTemplate,
  gaming: GamingTemplate,
  editorial: EditorialTemplate,
  polaroid: PolaroidTemplate,
} as const

export type TemplateId = keyof typeof TEMPLATES

export interface TemplatePreset {
  id: TemplateId
  name: string
  defaultBg: string
  defaultTitle: string
}

export const TEMPLATE_PRESETS: readonly TemplatePreset[] = [
  { id: 'classic', name: '典藏黑金', defaultBg: '#12100e', defaultTitle: '#f8f3e6' },
  { id: 'modern', name: '极光琉璃', defaultBg: '#11162b', defaultTitle: '#ffffff' },
  { id: 'minimal', name: '电影票根', defaultBg: '#f4efe6', defaultTitle: '#1f1d1a' },
  { id: 'gaming', name: '赛博终端', defaultBg: '#0b101b', defaultTitle: '#f1f5f9' },
  { id: 'editorial', name: '日系刊物', defaultBg: '#141418', defaultTitle: '#ffffff' },
  { id: 'polaroid', name: '星尘相册', defaultBg: '#1b1528', defaultTitle: '#fff7fb' },
] as const
