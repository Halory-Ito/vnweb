<a id="readme-top"></a>

<div align="center">
  <a href="https://github.com/Halory-Ito/vnweb">
    <img src="app/icon.png" alt="vnweb" width="84" height="84" />
  </a>

  <h1>vnweb</h1>

  <p>颜值低、不全能的视觉小说管理软件</p>

  <p><strong>简体中文</strong> · <a href="./README.en.md">English</a></p>

  <p>
    <a href="https://github.com/Halory-Ito/vnweb/stargazers"><img src="https://img.shields.io/github/stars/Halory-Ito/vnweb?style=flat-square" alt="Stars" /></a>
    <a href="https://github.com/Halory-Ito/vnweb/network/members"><img src="https://img.shields.io/github/forks/Halory-Ito/vnweb?style=flat-square" alt="Forks" /></a>
    <a href="https://github.com/Halory-Ito/vnweb/issues"><img src="https://img.shields.io/github/issues/Halory-Ito/vnweb?style=flat-square" alt="Issues" /></a>
    <a href="./LICENSE"><img src="https://img.shields.io/badge/License-AGPL--3.0-blue?style=flat-square" alt="AGPL-3.0 License" /></a>
  </p>

  <p>
    <strong><a href="https://vnweb.up.railway.app/">在线演示</a></strong> · <a href="https://github.com/Halory-Ito/vnweb/releases/latest">下载桌面版</a> ·
    <a href="#-功能特性">功能特性</a> ·
    <a href="#-ai-助手与-webmcp">AI 助手</a> ·
    <a href="https://vnweb.pages.dev/">文档</a> ·
    <a href="#-qq-交流群">QQ 交流群</a> ·
    <a href="https://github.com/Halory-Ito/vnweb/issues/new">问题反馈</a>
  </p>
</div>

vnweb 是开源的视觉小说与单机游戏管理工具，用于管理游戏库、角色、CG、OST、攻略和游玩记录。数据存储在本地 SQLite 数据库和文件目录中，不依赖云端服务。提供 Windows 桌面版，也支持通过 Node.js 或 Docker 自行部署。

## ✨ 功能特性

全局命令面板（`Ctrl + K`）：跨模块检索游戏、角色、回忆、攻略、OST 和台词摘录，支持继续上次游玩和随机选择游戏。

### 📚 游戏库与入库

- **游戏库**：支持文件夹、列表、网格、混合四种布局；可按开发商、标签、评分、游玩状态分类；支持收藏夹、批量编辑、重复条目合并；持久化面板宽度和滚动位置。
- **多平台发现**：支持 VNDB、Bangumi、Steam、YMGal，可按评分、人气、近期发售浏览；可新建条目或绑定到已有游戏，并校验外部条目是否已被绑定。
- **本地扫描**：支持逐层浏览目录、按选中的子目录扫描、配置排除规则；扫描结果先预览，确认后写入游戏与角色；失败项可修改名称或平台 ID 后单独重试；无法匹配元数据时，可用本地可执行文件创建条目。
- **第三方数据导入**：支持 Playnite、Vnite、PotatoVN；导入前预览并检测重复，可选导入游玩记录、图片、收藏夹、回忆、角色，对重复游戏可选择保留当前库、来源数据或合并。
- **元数据与图片**：支持多数据源补全，可按字段选择更新范围；接入 14 个图片源，覆盖封面、背景、图标、Logo，支持分页、高级筛选和按图片类型排序；VNDB 支持按发行版本选择封面。
- **平台开关**：在「设置 → 平台」按功能分类启停数据源。公开来源默认开启，需要密钥的来源默认关闭；停用后，对应入口在界面中隐藏，服务端同步校验。

### 🎮 启动与游玩追踪

- **启动与计时**：Windows 下直接启动游戏并计时；支持按文件、目录、进程三种方式追踪，可配置为仅在游戏窗口处于前台时计时；异常中断后从检查点恢复，离线时间不计入。
- **Magpie**：启动游戏时可联动启动 Magpie，支持按游戏设置跟随全局、开启或关闭。
- **存档备份**：游戏退出时自动备份存档，保留历史版本；恢复前先保存当前存档。
- **状态与评分同步**：游玩状态和评分可同步至 Bangumi、VNDB；支持自定义状态映射和推送状态指示颜色。
- **时长与成就**：读取 HowLongToBeat 和 Steam 的平均通关时长；支持同步 Steam 游玩时长；详情页展示 Steam 成就及全球解锁率。

### 🔍 游戏详情

详情页以标签页组织：概览、角色、CG、截图、PV、OST、回忆、摘录、攻略、成就、圣地巡礼。

- **封面**：支持盒装和视差两种展示效果；从游戏库进入详情页时使用共享过渡动画。
- **CG 与截图**：CG 提供全屏弧形相册，支持拖动、滚轮和键盘切换；截图读取本地目录，按子目录名或文件名前缀匹配游戏，支持缩放、旋转和键盘切换的大图查看器。
- **圣地巡礼**：按关联的 Bangumi 条目读取 Anitabi 的取景地和场景图；支持在内置地图和 Anitabi 原版地图之间切换。

### 👤 角色、摘录与攻略

- **角色管理**：支持从 Bangumi、VNDB、YMGal 批量导入；同步模式分为按角色名合并去重和清空后覆盖；支持订阅角色生日，首页按剩余天数排序，生日当天提醒。
- **CG 管理**：支持拖拽上传、本地目录导入、在线搜图和链接添加；支持分类、批量管理；可设为游戏封面或应用背景。
- **摘录**：记录台词并关联角色；点击卡片复制；支持按游戏导出 XLSX，也支持导入 XLSX，重复项自动跳过，匹配失败的行返回行号。
- **回忆**：基于 MDX 编写，支持图片、frontmatter、自定义元数据和目录；可关联 OST 曲目，打开时自动播放。
- **攻略**：按路线、结局、步骤记录进度，路线和结局支持拖拽排序；支持 JSON 导入，导出为文件或复制到剪贴板。

### 🎵 原声与视频

- **OST**：支持从网易云音乐、KHInsider 导入专辑，也可读取网易云用户歌单并导入；支持上传本地音频并自动匹配同名 `.lrc` 歌词；支持跨专辑选曲创建自定义专辑；专辑可不关联游戏。
- **播放器**：提供迷你、悬浮、全屏沉浸三种形态；顶栏同步显示歌词；支持待播队列。网易云播放可选 Meting 或 Enhanced API。
- **PV**：支持按游戏名、Steam AppID 或商店链接检索预告片，也可上传本地视频；支持自定义分类；详情页点击封面播放。
- **视频解析**：按需安装 yt-dlp 和 FFmpeg 后，可解析 Bilibili、YouTube 链接，选择清晰度下载 MP4，并加载弹幕或聊天回放。

### 📊 记录与趣味

- **首页**：展示游玩速览、每日和年度目标、月度热力图、当日生日角色、「那年今日」。
- **统计与报告**：提供总览、单次时长分布、排行榜；支持导出周报、月报、年报海报和计时记录。
- **时间线**：按日期展示游玩、通关、入库和状态变更；支持水平和垂直两种模式；滚动时背景按季节或当前游戏切换。
- **游戏九宫格**：选择九款游戏，可设置标题、比例和间距，导出 PNG。
- **从拉到夯**：将游戏拖入五个档位；支持档内排序、撤销、自选范围，导出 PNG。
- **游戏大赏**：按年份和奖项展示冠军、领奖台和完整排名，并标注已入库的获奖作品。

### 🎨 外观与数据

- **外观**：支持自定义字体、字号、主题色，卡片与按钮的背景、透明度、模糊度；背景图可来自本地上传或 CG 库，时间线支持四季背景；可修改软件名称与图标，配置启动动画、原生标题栏和空状态插画。
- **隐私**：防剧透模式模糊简介和标签；NSFW 内容可一键隐藏。
- **备份与同步**：本地备份导出为 ZIP；支持 WebDAV、S3 同步；备份内容按类别选择；上传和下载前显示统计预览，传输时显示进度。
- **访问控制**：默认仅监听本机；可展示局域网地址；支持 IP 白名单和黑名单。
- **运行方式**：Windows 桌面版、命令行、Docker、Node.js。

## 🤖 AI 助手与 WebMCP

支持接入兼容 OpenAI 接口的模型服务。对话支持流式输出、思考过程折叠，以及图片和文本附件（含粘贴截图）。助手通过 WebMCP 调用 vnweb 的功能，候选结果渲染为可交互卡片，用户确认后，选择结果回传给模型继续执行。

示例：为游戏补齐 OST 时，助手搜索专辑并返回候选卡片，用户选择整张专辑或指定曲目后执行导入。

<details>
<summary>WebMCP 工具</summary>

| 工具                   | 说明                                                                  |
| ---------------------- | --------------------------------------------------------------------- |
| `add_game_to_library`  | 按名称搜索并加入游戏库，自动从 SteamGridDB 配置封面、背景、图标与徽标 |
| `sync_game_characters` | 同步指定游戏的角色资料与立绘，支持按数据源与外链 ID 绑定              |
| `sync_game_pv`         | 同步 Steam 预告片；未绑定时按名称搜索并渲染候选卡片供点选             |
| `search_game_ost`      | 在 khinsider / 网易云搜索 OST 专辑，返回可多选的候选卡片              |
| `import_game_ost`      | 批量或挑选曲目导入所选 OST 专辑（同名专辑默认跳过）                   |
| `import_game_guide`    | 将上传的攻略文本整理为结构化 JSON 并导入指定游戏                      |
| `export_quotes_xlsx`   | 按关键词或创建日期筛选摘录并导出 XLSX                                 |

</details>

## 💬 QQ 交流群

用于使用反馈和视觉小说交流。群号：**1055570982**，也可扫描下方二维码加入。点击图片查看原图。

<details>
<summary>入群二维码</summary>

<a href="./images/qq-group.jpg">
  <img src="./images/qq-group.jpg" alt="VNWeb QQ 交流群入群二维码（1055570982）" width="240" />
</a>

</details>

## 🤝 参与贡献

欢迎提交 Issue 和 Pull Request。流程：Fork → 新建分支 → 提交改动 → 发起 PR。提交前执行 `npm run lint && npm run fmt:check && npm run build`。

## 📄 许可证

本项目采用 [GNU Affero General Public License v3.0 (AGPL-3.0)](./LICENSE) 许可证，详见 [LICENSE](./LICENSE)。

## 🙏 致谢

- 资料与攻略来源：[VNDB](https://vndb.org/)、[Bangumi](https://bgm.tv/)、[Steam](https://store.steampowered.com/)、[YMGal](https://www.ymgal.games/)、[SteamGridDB](https://www.steamgriddb.com/)、[HowLongToBeat](https://howlongtobeat.com/)、[Anitabi](https://www.anitabi.cn/)、[yjgalgame](https://www.yjgalgame.com/)。
- 主要依赖：[Next.js](https://nextjs.org/)、[React](https://react.dev/)、[shadcn/ui](https://ui.shadcn.com/)、[Drizzle ORM](https://orm.drizzle.team/)。

<p align="right">(<a href="#readme-top">回到顶部</a>)</p>
