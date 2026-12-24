import dayjs from 'dayjs'
import { sql } from 'drizzle-orm'
import { index, int, primaryKey, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core'

import type { PvMetadata } from '@/types/pv'

// 游戏信息表
export const GameInfoTable = sqliteTable('game_info', {
  id: int().primaryKey({ autoIncrement: true }),
  date: text().notNull(), // 发布日期
  cover: text().default(''), // 封面图片
  icon: text().default(''), // 图标
  logo: text().default(''), // logo
  bg: text().default(''), // 背景图片
  summary: text().notNull(), // 游戏简介
  name: text().notNull(), // 游戏名称
  nameCn: text().notNull(), // 游戏中文名称
  tags: text().notNull(), // 游戏标签，逗号分隔
  nsfw: int().notNull(), // 是否包含成人内容，0或1
  ailases: text().notNull(), // 游戏别名，逗号分隔
  platforms: text().notNull(), // 游戏平台，逗号分隔
  gameType: text().notNull(), // 游戏类型
  gameEngine: text().notNull(), // 游戏引擎
  music: text().notNull(), // 音乐制作
  script: text().notNull(), // 剧本创作
  graphic: text().notNull(), // 美术设计
  originalPainter: text().notNull(), // 原画
  animationProduction: text().notNull(), // 动画制作
  developer: text().notNull(), // 开发商
  publisher: text().notNull(), // 发行商
  programmer: text().notNull(), // 程序制作
  saveDir: text().default(''), // 游戏存档目录
  createdAt: text()
    .default('')
    .$defaultFn(() => dayjs().toString()), // 创建时间
  updatedAt: text()
    .default('')
    .$defaultFn(() => dayjs().toString()), // 更新时间
})

// 游戏 PV 表
export const GamePvTable = sqliteTable('game_pv', {
  id: int().primaryKey({ autoIncrement: true }),
  gameId: int().notNull(),
  name: text().notNull(), // pv名称
  url: text().notNull(), // pv链接地址
  createdAt: text()
    .default('')
    .$defaultFn(() => dayjs().toString()), // 创建时间
  updatedAt: text()
    .default('')
    .$defaultFn(() => dayjs().toString()), // 更新时间
})

export const PvCategoryListTable = sqliteTable('pv_category_list', {
  id: int().primaryKey(),
  names: text({ mode: 'json' }).$type<string[]>().notNull(),
})

export const GamePvMetadataTable = sqliteTable('game_pv_metadata', {
  pvId: int()
    .primaryKey()
    .references(() => GamePvTable.id, { onDelete: 'cascade' }),
  metadata: text({ mode: 'json' }).$type<PvMetadata>().notNull(),
})

// 调整：游戏 OST 表
export const GameOstTable = sqliteTable('game_ost', {
  id: int().primaryKey({ autoIncrement: true }),
  gameId: int().notNull(),
  name: text().notNull(), // ost名称
  cover: text().notNull(), // ost封面图片链接
  resource: text().default(''), // OST 曲目资源来源，如 khinsider、netease 等
  sourceRef: text().default(''), // 在线导入引用，如 netease:album:123
  createdAt: text()
    .default('')
    .$defaultFn(() => dayjs().toString()), // 创建时间
  updatedAt: text()
    .default('')
    .$defaultFn(() => dayjs().toString()), // 更新时间
})

// 游戏 OST 曲目表（包含歌词信息）
export const GameOstSongsTable = sqliteTable(
  'game_ost_songs',
  {
    id: int().primaryKey({ autoIncrement: true }),
    gameId: int().notNull(),
    ostId: int().notNull(), // 关联的 OST id
    name: text().notNull(), // OST 曲目名称
    url: text().notNull(), // OST 曲目链接地址
    mediaType: text().default(''), // OST 曲目媒体类型，如 mp3、flac 等
    lyricsText: text().default(''), // 歌词文本
    lyricsPath: text().default(''), // 歌词文件路径（如 .lrc 文件本地路径）
    createdAt: text()
      .default('')
      .$defaultFn(() => dayjs().toString()), // 创建时间
    updatedAt: text()
      .default('')
      .$defaultFn(() => dayjs().toString()), // 更新时间
  },
  (table) => [index('game_ost_songs_ostId_idx').on(table.ostId)],
)

export const GameStatusTable = sqliteTable('game_status', {
  id: int().primaryKey({ autoIncrement: true }),
  name: text().notNull(),
  color: text().notNull(),
})

export const GameStatusMappingTable = sqliteTable('game_status_mapping', {
  statusId: int('status_id').primaryKey(),
  bangumi: int(),
  vndb: int(),
})

// 游戏游玩表
export const GameStatusPushTable = sqliteTable(
  'game_status_push',
  {
    gameId: int('game_id').notNull(),
    provider: text().notNull(),
    accountId: text('account_id').notNull(),
    externalId: text('external_id').notNull(),
    target: int().notNull(),
    pushedAt: text('pushed_at').notNull(),
  },
  (table) => [primaryKey({ columns: [table.gameId, table.provider] })],
)

// 游戏评分平台推送记录表
export const GameRatingPushTable = sqliteTable(
  'game_rating_push',
  {
    gameId: int('game_id').notNull(),
    provider: text().notNull(),
    accountId: text('account_id').notNull(),
    externalId: text('external_id').notNull(),
    rating: int().notNull(),
    pushedAt: text('pushed_at').notNull(),
  },
  (table) => [primaryKey({ columns: [table.gameId, table.provider] })],
)

export const GamePlayTable = sqliteTable(
  'game_play',
  {
    id: int().primaryKey({ autoIncrement: true }),
    gameId: int().notNull(),
    exePath: text().default(''), // 游戏可执行文件路径
    isRunning: int().default(0), // 是否正在计时，0否1是
    totalPlayTime: int().default(0), // 游戏游玩时间，单位为秒
    playCount: int().default(0), // 游戏游玩次数
    rating: int().default(0), // 游戏评分，0-10分
    lastLaunchedAt: text().default(''), // 上次游玩时间
    status: int().default(0), // 游戏状态 ID，-1 表示未知
    completedAt: text().default(''), // 完成时间（状态转为已完成/多周目时记录）
    pid: int().default(0), // 游戏进程ID
    trackingMode: text().default('file'), // 追踪模式：file / directory / process
    trackingTarget: text().default(''), // 自定义追踪目标（文件/目录/进程名）
    trackingLastSeenAt: text().default(''),
    trackingActiveSeconds: int().default(0), // 当前运行会话累计的有效游玩秒数（含窗口激活过滤）
    magpieConfig: text().default(''), // 分游戏 Magpie 配置（JSON）
  },
  (table) => [index('game_play_gameId_idx').on(table.gameId)],
)

// 游戏记录表
export const GameRecordTable = sqliteTable(
  'game_record',
  {
    id: int().primaryKey({ autoIncrement: true }),
    gameId: int().notNull(),
    playTime: int().default(0), // 游戏游玩时间，单位为秒
    playDate: text().default(''), // 游戏游玩日期
    endedAt: text(), // 已知的实际结束时间，与有效游玩秒数分别记录
  },
  (table) => [
    index('game_record_playDate_idx').on(table.playDate),
    index('game_record_gameId_playDate_idx').on(table.gameId, table.playDate),
  ],
)

export const GameStatusEventTable = sqliteTable(
  'game_status_event',
  {
    id: int().primaryKey({ autoIncrement: true }),
    gameId: int()
      .notNull()
      .references(() => GameInfoTable.id, { onDelete: 'cascade' }),
    changedAt: text().notNull(),
    previousStatus: int(),
    status: int().notNull().default(3),
    previousName: text(),
    statusName: text(),
  },
  (table) => [index('game_status_event_game_idx').on(table.gameId)],
)

// 游戏 id 与外部数据源 id 的映射表
export const GameIdMapTable = sqliteTable(
  'game_id_map',
  {
    id: int().primaryKey({ autoIncrement: true }),
    gameId: int().notNull(),
    provider: text().notNull(), // 数据源名称，如 vndb、steam、bgm 等
    externalId: text().notNull(), // 外部数据源的游戏 id
  },
  (table) => [
    index('game_id_map_provider_external_idx').on(
      table.provider,
      sql`lower(trim(${table.externalId}))`,
    ),
    uniqueIndex('game_id_map_game_provider_external_unique').on(
      table.gameId,
      table.provider,
      table.externalId,
    ),
  ],
)

// 游戏相关人物表
export const CharacterTable = sqliteTable(
  'character',
  {
    id: int().primaryKey({ autoIncrement: true }),
    gameId: int().notNull(),
    vndbId: text().notNull(), // VNDB 角色 id，例如 c123
    name: text().notNull(), // 角色名称
    original: text().default(''), // 角色原文名
    description: text().default(''), // 角色简介
    imageUrl: text().default(''), // 角色图片链接
    bloodType: text().default(''), // 血型
    height: int(), // 身高(cm)
    weight: int(), // 体重(kg)
    bust: int(), // 胸围(cm)
    waist: int(), // 腰围(cm)
    hips: int(), // 臀围(cm)
    age: int(), // 年龄
    birthdayMonth: int(), // 生日(月)
    birthdayDay: int(), // 生日(日)
    sex: text().default(''), // 生理性别信息(JSON)
    gender: text().default(''), // 社会性别信息(JSON)
    createdAt: text()
      .default('')
      .$defaultFn(() => dayjs().toString()), // 创建时间
    updatedAt: text()
      .default('')
      .$defaultFn(() => dayjs().toString()), // 更新时间
  },
  (table) => [uniqueIndex('character_game_vndb_unique').on(table.gameId, table.vndbId)],
)

// 游戏回忆表
export const GameMemoryTable = sqliteTable('game_memory', {
  id: int().primaryKey({ autoIncrement: true }),
  gameId: int().notNull(),
  title: text().default(''), // 回忆标题
  description: text().default(''), // 回忆描述
  imageUrl: text().default(''), // 回忆图片链接
  createdAt: text()
    .default('')
    .$defaultFn(() => dayjs().toString()), // 创建时间
  updatedAt: text()
    .default('')
    .$defaultFn(() => dayjs().toString()), // 更新时间
})

// 第三方账号表
export const ThirdPartyAccountTable = sqliteTable('third_party_account', {
  id: int().primaryKey({ autoIncrement: true }),
  provider: text().notNull(), // 第三方账号提供商，如 vndb、steam、bgm 等
  accountId: text().notNull(), // 第三方账号的唯一标识
  accessToken: text().notNull(), // 第三方账号的访问令牌
  refreshToken: text().default(''), // 第三方账号的刷新令牌
  username: text().default(''), // 第三方账号的用户名
  avatar: text().default(''), // 第三方账号的头像链接
  expiresAt: text().notNull(), // 访问令牌过期时间
  createdAt: text()
    .default('')
    .$defaultFn(() => dayjs().toString()), // 创建时间
  updatedAt: text()
    .default('')
    .$defaultFn(() => dayjs().toString()), // 更新时间
})

// 游戏相关网站表
export const relateWebsiteTable = sqliteTable('relate_website', {
  id: int().primaryKey({ autoIncrement: true }),
  gameId: int().notNull(),
  name: text().notNull(), // 链接名称
  url: text().notNull(), // 链接地址
})

// 收藏夹信息表
export const CollectionTable = sqliteTable('collection', {
  id: int().primaryKey({ autoIncrement: true }),
  name: text().notNull(), // 收藏夹名称
  createdAt: text()
    .default('')
    .$defaultFn(() => dayjs().toString()), // 创建时间
  updatedAt: text()
    .default('')
    .$defaultFn(() => dayjs().toString()), // 更新时间
})

// 收藏夹关联游戏表
export const CollectionGameTable = sqliteTable(
  'collection_game',
  {
    id: int().primaryKey({ autoIncrement: true }),
    collectionId: int().notNull(),
    gameId: int().notNull(),
  },
  (table) => [
    index('collection_game_collectionId_idx').on(table.collectionId),
    index('collection_game_gameId_idx').on(table.gameId),
  ],
)

// 扫描目录列表
export const ScannerTable = sqliteTable('scanner', {
  id: int().primaryKey({ autoIncrement: true }),
  directory: text().notNull(), // 目录路径
  provider: text().notNull(), // 数据源，与添加游戏的 provider 一致
  progress: int().default(0), // 扫描进度，0-100
  gameCount: int().default(0), // 扫描到的游戏数量
  scanMode: int().default(0), // 分为按照层级和按照可执行文件两种扫描方式，0层级扫描、1可执行文件扫描
  scanLevel: int().default(0), // 层级扫描深度，0 表示第一层子目录
  excludeDirs: text().default(''), // 扫描时排除的目录，逗号分隔
  downloadCharacters: int().default(0), // 扫描时是否自动下载角色信息，0否1是
  createdAt: text()
    .default('')
    .$defaultFn(() => dayjs().toString()), // 创建时间
  updatedAt: text()
    .default('')
    .$defaultFn(() => dayjs().toString()), // 更新时间
})

// 扫描失败表
export const ScanErrorTable = sqliteTable('scan_error', {
  id: int().primaryKey({ autoIncrement: true }),
  directory: text().notNull(), // 目录路径
  error: text().notNull(), // 错误信息
  status: int().default(0), // 错误状态，0未处理、1已修复
  createdAt: text()
    .default('')
    .$defaultFn(() => dayjs().toString()), // 创建时间
  updatedAt: text()
    .default('')
    .$defaultFn(() => dayjs().toString()), // 更新时间
})

// 游戏台词摘录表
export const GameQuoteTable = sqliteTable('game_quote', {
  id: int().primaryKey({ autoIncrement: true }),
  gameId: int().notNull(),
  content: text().notNull(), // 台词内容
  characterId: text().default(''), // 说台词的角色id，关联 CharacterTable 的 id
  context: text().default(''), // 台词上下文信息
  createdAt: text()
    .default('')
    .$defaultFn(() => dayjs().toString()), // 创建时间
  updatedAt: text()
    .default('')
    .$defaultFn(() => dayjs().toString()), // 更新时间
})

/**
 * 攻略相关
 */

// 攻略主表 - 关联游戏
export const GameGuideTable = sqliteTable('game_guide', {
  id: int().primaryKey({ autoIncrement: true }),
  gameId: int().notNull(), // 关联 GameInfoTable
  name: text().notNull(), // 攻略名称（游戏名称）
  cover: text().default(''), // 封面图片
  level: int().default(0), // 难度等级
  tips: text().default(''), // 提示信息，JSON 数组
  finished: int().default(0), // 是否完成，0否1是
  createdAt: text()
    .default('')
    .$defaultFn(() => dayjs().toString()), // 创建时间
  updatedAt: text()
    .default('')
    .$defaultFn(() => dayjs().toString()), // 更新时间
})

// 攻略路线表
export const GuideRouteTable = sqliteTable(
  'guide_route',
  {
    id: int().primaryKey({ autoIncrement: true }),
    guideId: int().notNull(), // 关联 GameGuideTable
    name: text().notNull(), // 路线名称
    finished: int().default(0), // 是否完成，0否1是
    sortOrder: int().default(0), // 排序顺序
    createdAt: text()
      .default('')
      .$defaultFn(() => dayjs().toString()), // 创建时间
    updatedAt: text()
      .default('')
      .$defaultFn(() => dayjs().toString()), // 更新时间
  },
  (table) => [index('guide_route_guideId_idx').on(table.guideId)],
)

// 攻略结局表
export const GuideEndingTable = sqliteTable(
  'guide_ending',
  {
    id: int().primaryKey({ autoIncrement: true }),
    routeId: int().notNull(), // 关联 GuideRouteTable
    name: text().notNull(), // 结局名称
    type: text().default('normal'), // 结局类型：normal/bad/true
    cover: text().default(''), // 结局封面图片
    cg: text().default(''), // 如果有CG则替换封面
    requirements: text().default(''), // 开启条件
    finished: int().default(0), // 是否完成，0否1是
    sortOrder: int().default(0), // 排序顺序
    createdAt: text()
      .default('')
      .$defaultFn(() => dayjs().toString()), // 创建时间
    updatedAt: text()
      .default('')
      .$defaultFn(() => dayjs().toString()), // 更新时间
  },
  (table) => [index('guide_ending_routeId_idx').on(table.routeId)],
)

// 攻略步骤表
export const GuideStepTable = sqliteTable(
  'guide_step',
  {
    id: int().primaryKey({ autoIncrement: true }),
    endingId: int().notNull(), // 关联 GuideEndingTable
    type: text().default('choice'), // 步骤类型：choice/save/load/note
    content: text().notNull(), // 步骤内容
    group: text().default(''), // 日期分组（如"7月25日"）
    prefix: text().default(''), // 前缀标记（如★）
    subfix: text().default(''), // 后缀说明
    finished: int().default(0), // 是否完成，0否1是
    sortOrder: int().default(0), // 排序顺序
    createdAt: text()
      .default('')
      .$defaultFn(() => dayjs().toString()), // 创建时间
    updatedAt: text()
      .default('')
      .$defaultFn(() => dayjs().toString()), // 更新时间
  },
  (table) => [index('guide_step_endingId_idx').on(table.endingId)],
)

// 游戏 CG 表
export const CGTable = sqliteTable(
  'cg',
  {
    id: int().primaryKey({ autoIncrement: true }),
    gameId: int().notNull(), // 关联 GameInfoTable
    name: text().default(''), // CG名称/标题
    url: text().notNull(), // CG图片链接
    thumbnail: text().default(''), // 缩略图链接
    category: text().default(''), // CG分类：scene/character/event/cg
    description: text().default(''), // CG描述
    source: text().default(''), // 来源：游戏内、官网、粉丝制作等
    width: int(), // 图片宽度
    height: int(), // 图片高度
    fileSize: int(), // 文件大小（字节）
    sortOrder: int().default(0), // 排序顺序
    createdAt: text()
      .default('')
      .$defaultFn(() => dayjs().toString()), // 创建时间
    updatedAt: text()
      .default('')
      .$defaultFn(() => dayjs().toString()), // 更新时间
  },
  (table) => [index('cg_gameId_idx').on(table.gameId)],
)

// 最近访问记录表
// 同一游戏 + 同一入口类型只保留一条，重复访问时更新 href 与 visitedAt
export const RecentVisitTable = sqliteTable('recent_visit', {
  id: int().primaryKey({ autoIncrement: true }),
  gameId: int().notNull(), // 关联 GameInfoTable
  type: text().notNull(), // 入口类型：detail、guide、ost、memory
  href: text().notNull(), // 访问路径
  visitedAt: text().default(''), // 访问时间
})

export const LibraryFolderLogoTable = sqliteTable('library_folder_logo', {
  href: text().primaryKey(),
  source: text(),
})
