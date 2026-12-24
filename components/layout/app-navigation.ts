import {
  BoxIcon,
  CompassIcon,
  Gamepad2Icon,
  HomeIcon,
  ImageIcon,
  MapIcon,
  MonitorUpIcon,
  MusicIcon,
  ScanIcon,
  SettingsIcon,
  TextQuoteIcon,
  UsersIcon,
  VideoIcon,
} from 'lucide-react'

export const primaryNavigation = [
  { title: '主页', href: '/', icon: HomeIcon },
  { title: '游戏库', href: '/game/home', icon: Gamepad2Icon },
  { title: '发现', href: '/discover', icon: CompassIcon },
  { title: '记录', href: '/record/overview', icon: BoxIcon },
  { title: '角色', href: '/character', icon: UsersIcon },
  { title: '攻略', href: '/guide', icon: MapIcon },
  { title: 'CG', href: '/cg', icon: ImageIcon },
  { title: 'PV', href: '/pv', icon: VideoIcon },
  { title: 'OST', href: '/ost', icon: MusicIcon },
  { title: '捕获', href: '/capture', icon: MonitorUpIcon },
  { title: '摘录', href: '/quote', icon: TextQuoteIcon },
]

export const scanNavigation = {
  title: '扫描',
  href: '/scan',
  icon: ScanIcon,
}

export const settingsNavigation = {
  title: '设置',
  href: '/settings/general',
  icon: SettingsIcon,
}

export const footerNavigation = [scanNavigation, settingsNavigation]

export function isActiveSection(section: string | null, href: string) {
  return (section ?? '') === href.split('/')[1]
}
