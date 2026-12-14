export interface ClassicStyleOptions {
  accentColor: string
  showFiligree: boolean
  showWatermark: boolean
  showHeroSpotlight: boolean
}

export interface ModernStyleOptions {
  auroraPrimary: string
  auroraSecondary: string
  showDotGrid: boolean
  showRankBadge: boolean
}

export interface MinimalStyleOptions {
  ticketCode: string
  showFilmSprockets: boolean
  showBarcode: boolean
  showStripes: boolean
}

export interface GamingStyleOptions {
  hudPrimary: string
  hudSecondary: string
  showHazardBar: boolean
  showLedMeter: boolean
}

export interface EditorialStyleOptions {
  accentColor: string
  issueLabel: string
  showTopTags: boolean
  showCoverStory: boolean
}

export interface PolaroidStyleOptions {
  paperColor: string
  tapeColor: string
  tiltIntensity: 'none' | 'soft' | 'playful'
  showSparkles: boolean
}

export interface TemplateStyleOptionsMap {
  classic: ClassicStyleOptions
  modern: ModernStyleOptions
  minimal: MinimalStyleOptions
  gaming: GamingStyleOptions
  editorial: EditorialStyleOptions
  polaroid: PolaroidStyleOptions
}

export type TemplateStyleKey = keyof TemplateStyleOptionsMap

export const DEFAULT_TEMPLATE_STYLE_OPTIONS: TemplateStyleOptionsMap = {
  classic: {
    accentColor: '#e6c57a',
    showFiligree: true,
    showWatermark: true,
    showHeroSpotlight: true,
  },
  modern: {
    auroraPrimary: '#818cf8',
    auroraSecondary: '#f472b6',
    showDotGrid: true,
    showRankBadge: true,
  },
  minimal: {
    ticketCode: 'HLR',
    showFilmSprockets: true,
    showBarcode: true,
    showStripes: true,
  },
  gaming: {
    hudPrimary: '#22d3ee',
    hudSecondary: '#fbbf24',
    showHazardBar: true,
    showLedMeter: true,
  },
  editorial: {
    accentColor: '#f43f5e',
    issueLabel: '',
    showTopTags: true,
    showCoverStory: true,
  },
  polaroid: {
    paperColor: '#faf8f5',
    tapeColor: '#f9a8d4',
    tiltIntensity: 'soft',
    showSparkles: true,
  },
}

export type TemplateStyleField<K extends TemplateStyleKey> =
  | {
      key: keyof TemplateStyleOptionsMap[K] & string
      label: string
      type: 'color'
    }
  | {
      key: keyof TemplateStyleOptionsMap[K] & string
      label: string
      type: 'switch'
    }
  | {
      key: keyof TemplateStyleOptionsMap[K] & string
      label: string
      type: 'text'
      placeholder?: string
      maxLength?: number
    }
  | {
      key: keyof TemplateStyleOptionsMap[K] & string
      label: string
      type: 'select'
      options: ReadonlyArray<{ value: string; label: string }>
    }

export const TEMPLATE_STYLE_FIELDS: {
  [K in TemplateStyleKey]: ReadonlyArray<TemplateStyleField<K>>
} = {
  classic: [
    { key: 'accentColor', label: '描金主题色', type: 'color' },
    { key: 'showFiligree', label: '四角花纹边框', type: 'switch' },
    { key: 'showWatermark', label: '年份大水印', type: 'switch' },
    { key: 'showHeroSpotlight', label: 'No.1 主角展台', type: 'switch' },
  ],
  modern: [
    { key: 'auroraPrimary', label: '极光主色', type: 'color' },
    { key: 'auroraSecondary', label: '极光辅色', type: 'color' },
    { key: 'showDotGrid', label: '点阵纹理', type: 'switch' },
    { key: 'showRankBadge', label: '年度称号徽章', type: 'switch' },
  ],
  minimal: [
    { key: 'ticketCode', label: '票号前缀', type: 'text', placeholder: 'HLR', maxLength: 8 },
    { key: 'showFilmSprockets', label: '35mm 胶片齿孔', type: 'switch' },
    { key: 'showBarcode', label: '副券条形码', type: 'switch' },
    { key: 'showStripes', label: '纸面斜纹纹理', type: 'switch' },
  ],
  gaming: [
    { key: 'hudPrimary', label: 'HUD 主霓虹色', type: 'color' },
    { key: 'hudSecondary', label: '战术高亮色', type: 'color' },
    { key: 'showHazardBar', label: '顶部警戒条', type: 'switch' },
    { key: 'showLedMeter', label: 'LED 评分能量条', type: 'switch' },
  ],
  editorial: [
    { key: 'accentColor', label: '刊物主题色', type: 'color' },
    { key: 'issueLabel', label: '刊号徽章', type: 'text', placeholder: 'VOL.26', maxLength: 12 },
    { key: 'showCoverStory', label: '头版焦点区', type: 'switch' },
    { key: 'showTopTags', label: '高频标签', type: 'switch' },
  ],
  polaroid: [
    { key: 'paperColor', label: '相纸底色', type: 'color' },
    { key: 'tapeColor', label: '和纸胶带色', type: 'color' },
    {
      key: 'tiltIntensity',
      label: '相片倾斜度',
      type: 'select',
      options: [
        { value: 'none', label: '平正对齐' },
        { value: 'soft', label: '柔和微倾' },
        { value: 'playful', label: '活泼错落' },
      ],
    },
    { key: 'showSparkles', label: '星芒装饰', type: 'switch' },
  ],
}
