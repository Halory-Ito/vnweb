import { atomWithStorage } from 'jotai/utils'

export type ImmersiveThemeId =
  | 'tune'
  | 'sonnet'
  | 'tempera'
  | 'lumiere'
  | 'hanabi'
  | 'machi'
  | 'nebbia'
  | 'metaphor'
  | 'classic'
  | 'cadenza'
  | 'partita'
  | 'fume'
  | 'tilt'
  | 'claddagh'
  | 'monet'
  | 'pendolo'
  | 'cappella'
  | 'diorama'
  | 'still'
  | 'backdrop'

export type ImmersiveBackgroundId = 'auto' | 'common' | 'latent' | 'sora' | 'nomand' | 'monet-bg'

export const immersiveThemeAtom = atomWithStorage<ImmersiveThemeId>(
  'ost-player-immersive-theme',
  'monet',
)

export const immersiveBackgroundAtom = atomWithStorage<ImmersiveBackgroundId>(
  'ost-player-immersive-background',
  'auto',
)

export const immersiveCinemaAtom = atomWithStorage<boolean>('ost-player-immersive-cinema', false)

export const immersiveRandomPerSongAtom = atomWithStorage<boolean>(
  'ost-player-immersive-random-per-song',
  false,
)

export type ImmersiveThemeMeta = {
  id: ImmersiveThemeId
  label: string
  subtitle: string
  palette: [string, string, string, string]
  /** 独立绘制完整画面世界（不叠加通用封面背景与独立背景层） */
  selfBackground?: boolean
  /** 固定暗色舞台世界，自动切换全屏顶栏与控件为深色对比度 */
  darkStage?: boolean
  /** 完全不挂载动态画布（如静止、映景） */
  noCanvas?: boolean
}

export type ImmersiveBackgroundMeta = {
  id: ImmersiveBackgroundId
  label: string
  subtitle: string
  palette: [string, string, string, string]
}

export const IMMERSIVE_THEMES: ImmersiveThemeMeta[] = [
  {
    id: 'tune',
    label: '调谐',
    subtitle: '字符画场景、像素小角色与漂移歌词',
    palette: ['#38bdf8', '#a3e635', '#f59e0b', '#e2e8f0'],
    selfBackground: true,
  },
  {
    id: 'sonnet',
    label: '商籁',
    subtitle: '镂空巨字、取景画框与诗稿分镜',
    palette: ['#e2e8f0', '#f59e0b', '#94a3b8', '#fde68a'],
  },
  {
    id: 'tempera',
    label: '凝彩',
    subtitle: '几何色块拼贴、半调网点与反色字影',
    palette: ['#f43f5e', '#3b82f6', '#facc15', '#10b981'],
  },
  {
    id: 'lumiere',
    label: '绘光',
    subtitle: '暗场体积光束、光学取景框与逐字照亮',
    palette: ['#fde68a', '#fbbf24', '#93c5fd', '#f8fafc'],
    darkStage: true,
  },
  {
    id: 'hanabi',
    label: '花火',
    subtitle: '日式色块拼贴、世界上升与夜空礼花',
    palette: ['#fb7185', '#fbbf24', '#c084fc', '#38bdf8'],
    darkStage: true,
  },
  {
    id: 'machi',
    label: '町景',
    subtitle: '雨夜霓虹街角、湿路倒影与 LED 屏',
    palette: ['#ec4899', '#22d3ee', '#f59e0b', '#6366f1'],
    selfBackground: true,
    darkStage: true,
  },
  {
    id: 'nebbia',
    label: '雾笺',
    subtitle: '雨夜起雾车窗、水珠折射与透雾写字',
    palette: ['#60a5fa', '#f472b6', '#fbbf24', '#cbd5e1'],
    selfBackground: true,
    darkStage: true,
  },
  {
    id: 'metaphor',
    label: '隐喻',
    subtitle: '水墨融球对撞、物理线稿与硬切分镜',
    palette: ['#94a3b8', '#f43f5e', '#cbd5e1', '#64748b'],
    selfBackground: true,
  },
  {
    id: 'classic',
    label: '流光',
    subtitle: '单行居中大字、逐词旋转点亮与轻浮',
    palette: ['#60a5fa', '#a78bfa', '#38bdf8', '#f472b6'],
  },
  {
    id: 'cadenza',
    label: '心象',
    subtitle: '单字散落星云与焦点光圈环绕',
    palette: ['#c084fc', '#60a5fa', '#f9a8d4', '#fde68a'],
  },
  {
    id: 'partita',
    label: '云阶',
    subtitle: '阶梯缩进乐谱排版与秩序光阶延伸',
    palette: ['#38bdf8', '#818cf8', '#a78bfa', '#67e8f9'],
  },
  {
    id: 'fume',
    label: '浮名',
    subtitle: '满屏立体景深交错、虚实烟雾与推移',
    palette: ['#94a3b8', '#cbd5e1', '#64748b', '#e2e8f0'],
  },
  {
    id: 'tilt',
    label: '倾诉',
    subtitle: '自动断行、斜体错落强调与低语节奏',
    palette: ['#fb923c', '#f472b6', '#facc15', '#c084fc'],
  },
  {
    id: 'claddagh',
    label: '回环',
    subtitle: '倾斜椭圆轨道循环推进与光轴律动',
    palette: ['#2dd4bf', '#38bdf8', '#818cf8', '#f472b6'],
  },
  {
    id: 'monet',
    label: '莫奈',
    subtitle: '海报双栏排版、油画柔光与底部频谱',
    palette: ['#7c98d6', '#d8a7b1', '#88c9bf', '#e6c786'],
  },
  {
    id: 'pendolo',
    label: '时计',
    subtitle: '机械齿轮表盘、封面中轴与弧线推进',
    palette: ['#d97706', '#fbbf24', '#94a3b8', '#fef3c7'],
  },
  {
    id: 'cappella',
    label: '群唱',
    subtitle: '左右交替对话气泡、头像与表情对唱',
    palette: ['#34d399', '#60a5fa', '#f472b6', '#fbbf24'],
  },
  {
    id: 'diorama',
    label: '镜台',
    subtitle: '透视镜台舞台、水镜倒影与涟漪波纹',
    palette: ['#38bdf8', '#a855f7', '#2dd4bf', '#e0f2fe'],
  },
  {
    id: 'still',
    label: '静止',
    subtitle: '静态三行居中、无动效与超低资源占用',
    palette: ['#94a3b8', '#cbd5e1', '#64748b', '#e2e8f0'],
    selfBackground: true,
    noCanvas: true,
  },
  {
    id: 'backdrop',
    label: '映景',
    subtitle: '游戏详情背景柔光遮罩与电影缓动',
    palette: ['#60a5fa', '#c084fc', '#f472b6', '#38bdf8'],
    selfBackground: true,
    noCanvas: true,
  },
]

export const IMMERSIVE_BACKGROUNDS: ImmersiveBackgroundMeta[] = [
  {
    id: 'auto',
    label: '跟随效果',
    subtitle: '使用当前歌词效果专属氛围画布',
    palette: ['#60a5fa', '#c084fc', '#34d399', '#fbbf24'],
  },
  {
    id: 'common',
    label: '流体几何',
    subtitle: '柔光流体晕染与缓浮几何图形',
    palette: ['#38bdf8', '#818cf8', '#f472b6', '#2dd4bf'],
  },
  {
    id: 'latent',
    label: '隐现双层',
    subtitle: '像素抖动矩阵与流体光晕交织',
    palette: ['#a78bfa', '#38bdf8', '#fb7185', '#fde047'],
  },
  {
    id: 'sora',
    label: '星空',
    subtitle: '深邃缓慢流淌的闪烁星空与微光',
    palette: ['#93c5fd', '#e0f2fe', '#c4b5fd', '#fde68a'],
  },
  {
    id: 'nomand',
    label: '漫游纸感',
    subtitle: '纸张纹理、细密半调网点与柔焦',
    palette: ['#e2e8f0', '#cbd5e1', '#94a3b8', '#f59e0b'],
  },
  {
    id: 'monet-bg',
    label: '莫奈漂移',
    subtitle: '专辑封面大尺度柔焦漂移叠色',
    palette: ['#7c98d6', '#d8a7b1', '#88c9bf', '#e6c786'],
  },
]

const LEGACY_MAP: Record<string, ImmersiveThemeId> = {
  streamer: 'lumiere',
  mist: 'fume',
}

export function resolveImmersiveThemeId(id: string): ImmersiveThemeId {
  if (id in LEGACY_MAP) return LEGACY_MAP[id]
  if (IMMERSIVE_THEMES.some((item) => item.id === id)) return id as ImmersiveThemeId
  return 'monet'
}

export function getImmersiveTheme(id: ImmersiveThemeId | string): ImmersiveThemeMeta {
  const resolved = resolveImmersiveThemeId(id)
  return IMMERSIVE_THEMES.find((item) => item.id === resolved) ?? IMMERSIVE_THEMES[0]
}

export function resolveImmersiveBackgroundId(id: string): ImmersiveBackgroundId {
  if (IMMERSIVE_BACKGROUNDS.some((item) => item.id === id)) return id as ImmersiveBackgroundId
  return 'auto'
}

export function getImmersiveBackground(
  id: ImmersiveBackgroundId | string,
): ImmersiveBackgroundMeta {
  const resolved = resolveImmersiveBackgroundId(id)
  return IMMERSIVE_BACKGROUNDS.find((item) => item.id === resolved) ?? IMMERSIVE_BACKGROUNDS[0]
}

const RANDOM_THEME_POOL: ImmersiveThemeId[] = IMMERSIVE_THEMES.filter(
  (item) => item.id !== 'still' && item.id !== 'backdrop',
).map((item) => item.id)

export function pickRandomImmersiveTheme(current: ImmersiveThemeId): ImmersiveThemeId {
  const candidates = RANDOM_THEME_POOL.filter((id) => id !== current)
  if (candidates.length === 0) return current
  return candidates[Math.floor(Math.random() * candidates.length)]
}
