export function guideModules(lang: string) {
  const zh = lang === 'zh-CN'
  const page = (cn: string, en: string, path: string) => ({
    text: zh ? cn : en,
    link: (zh ? '/zh/' : '/') + path,
  })

  return [
    {
      text: zh ? '开始使用' : 'Getting Started',
      items: [
        page('安装桌面端', 'Install the Desktop App', 'guide/intro/installation-and-configuration'),
        page('快速开始', 'Quick Start', 'guide/intro/quick-start'),
        page('使用 vnweb', 'Using vnweb', 'guide/intro/what-is-vnweb'),
        page('主页总览', 'Home Dashboard', 'guide/feats/dashboard'),
        page('全局命令面板', 'Command Palette', 'guide/feats/command-palette'),
      ],
    },
    {
      text: zh ? '管理游戏' : 'Manage Games',
      items: [
        page('游戏库', 'Game Library', 'guide/feats/game-library'),
        page('游戏详情页', 'Game Details', 'guide/feats/game-details'),
        page('发现外部游戏', 'Discover Games', 'guide/feats/discover'),
        page('游戏资料', 'Game Metadata', 'guide/feats/platforms'),
        page('游玩记录', 'Play History', 'guide/feats/play-records'),
        page('时间线与趣味记录', 'Timeline and Fun', 'guide/feats/record-fun'),
        page('攻略与路线', 'Walkthroughs and Routes', 'guide/feats/walkthroughs'),
      ],
    },
    {
      text: zh ? '收藏内容' : 'Your Collections',
      items: [
        page('视频与原声', 'Videos and Soundtracks', 'guide/feats/media'),
        page('角色、摘录与回忆', 'Characters, Quotes, and Memories', 'guide/feats/game-notes'),
      ],
    },
    {
      text: zh ? '设置与帮助' : 'Settings and Help',
      items: [
        page('通用设置', 'General Settings', 'guide/feats/general-settings'),
        page('外观与主题设置', 'Appearance and Theme', 'guide/feats/custom-theme'),
        page('备份与恢复', 'Backup and Restore', 'guide/feats/save-backup'),
        page('WebMCP 工具', 'WebMCP Tools', 'guide/feats/ai-assistant'),
        page('数据存放位置', 'Find Your Data', 'about'),
        page('常见问题', 'Common Questions', 'guide/advanced/faq'),
      ],
    },
  ]
}
