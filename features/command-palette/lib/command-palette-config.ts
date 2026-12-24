import { atom } from 'jotai'
import {
  BookOpenIcon,
  BoxIcon,
  CompassIcon,
  DatabaseBackupIcon,
  Gamepad2Icon,
  HomeIcon,
  ImageIcon,
  InfoIcon,
  Link2Icon,
  MapIcon,
  MonitorUpIcon,
  MusicIcon,
  PaletteIcon,
  ScanIcon,
  SettingsIcon,
  SlidersHorizontalIcon,
  TextQuoteIcon,
  UsersIcon,
  VideoIcon,
  type LucideIcon,
} from 'lucide-react'

export const commandPaletteOpenAtom = atom(false)

export const OPEN_AGENT_EVENT = 'vnweb:open-agent'

export type CommandNavItem = {
  id: string
  label: string
  href: string
  icon: LucideIcon
  keywords: string[]
}

export const NAVIGATION_COMMANDS: CommandNavItem[] = [
  {
    id: 'nav-home',
    label: '主页',
    href: '/',
    icon: HomeIcon,
    keywords: ['home', 'dashboard', '首页'],
  },
  {
    id: 'nav-library',
    label: '游戏库',
    href: '/game/home',
    icon: Gamepad2Icon,
    keywords: ['game', 'library', '游戏'],
  },
  {
    id: 'nav-discover',
    label: '发现游戏',
    href: '/discover',
    icon: CompassIcon,
    keywords: ['discover', 'explore', 'rank', '发现', '榜单', '排行', '检索', 'vndb', 'bangumi'],
  },
  {
    id: 'nav-record',
    label: '游玩记录',
    href: '/record/overview',
    icon: BoxIcon,
    keywords: ['record', 'stats', '统计', '报告', '时长'],
  },
  {
    id: 'nav-scan',
    label: '扫描管理',
    href: '/scan',
    icon: ScanIcon,
    keywords: ['scan', '导入', '目录'],
  },
  {
    id: 'nav-character',
    label: '角色管理',
    href: '/character',
    icon: UsersIcon,
    keywords: ['character', '人物', '立绘'],
  },
  {
    id: 'nav-guide',
    label: '游戏攻略',
    href: '/guide',
    icon: MapIcon,
    keywords: ['guide', 'walkthrough'],
  },
  {
    id: 'nav-cg',
    label: 'CG 管理',
    href: '/cg',
    icon: ImageIcon,
    keywords: ['cg', 'gallery', '相册'],
  },
  {
    id: 'nav-pv',
    label: 'PV 管理',
    href: '/pv',
    icon: VideoIcon,
    keywords: ['pv', 'video', '预告'],
  },
  {
    id: 'nav-ost',
    label: 'OST 管理',
    href: '/ost',
    icon: MusicIcon,
    keywords: ['ost', 'music', '音乐'],
  },
  {
    id: 'nav-capture',
    label: '窗口捕获',
    href: '/capture',
    icon: MonitorUpIcon,
    keywords: ['capture', 'screen', 'screenshot', '屏幕', '截图', '窗口'],
  },
  {
    id: 'nav-quote',
    label: '台词摘录',
    href: '/quote',
    icon: TextQuoteIcon,
    keywords: ['quote', '摘录', '名台词'],
  },
]

export const SETTINGS_COMMANDS: CommandNavItem[] = [
  {
    id: 'settings-general',
    label: '设置 · 通用',
    href: '/settings/general',
    icon: SettingsIcon,
    keywords: ['settings', 'general', '端口', 'magpie', '防剧透', '通用'],
  },
  {
    id: 'settings-appearance',
    label: '设置 · 外观',
    href: '/settings/appearance',
    icon: SlidersHorizontalIcon,
    keywords: ['settings', 'appearance', '字体', '背景', '封面', '无边框', '外观'],
  },
  {
    id: 'settings-theme',
    label: '设置 · 主题',
    href: '/settings/theme',
    icon: PaletteIcon,
    keywords: ['settings', 'theme', '配色', '主题'],
  },
  {
    id: 'settings-memory',
    label: '设置 · 回忆',
    href: '/settings/memory',
    icon: BookOpenIcon,
    keywords: ['settings', 'memory', '元数据', '回忆'],
  },
  {
    id: 'settings-backup',
    label: '设置 · 备份',
    href: '/settings/backup',
    icon: DatabaseBackupIcon,
    keywords: ['settings', 'backup', 'webdav', 's3', '同步', '备份'],
  },
  {
    id: 'settings-sync',
    label: '设置 · 平台',
    href: '/settings/sync',
    icon: Link2Icon,
    keywords: ['settings', 'platform', 'steam', 'vndb', 'bangumi', 'ymgal', '平台'],
  },
  {
    id: 'settings-about',
    label: '设置 · 关于',
    href: '/settings/about',
    icon: InfoIcon,
    keywords: ['settings', 'about', 'update', '版本', '更新', '关于'],
  },
]

export const RECENT_VISIT_TYPE_LABEL: Record<string, string> = {
  detail: '详情',
  guide: '攻略',
  ost: 'OST',
  memory: '回忆',
}

export function matchesCommandQuery(label: string, keywords: string[], rawQuery: string): boolean {
  const query = rawQuery.trim().toLowerCase()
  if (!query) return true
  if (label.toLowerCase().includes(query)) return true
  return keywords.some((keyword) => keyword.toLowerCase().includes(query))
}
