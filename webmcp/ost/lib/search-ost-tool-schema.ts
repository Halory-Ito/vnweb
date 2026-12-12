// 「搜索游戏 OST 专辑」WebMCP 工具的定义
export const SEARCH_OST_TOOL_NAME = 'search_game_ost'

// usewebmcp 使用 JSON Schema（非 Zod），并由 schema 字面量推导 execute 的入参类型
export const searchOstToolInputSchema = {
  type: 'object',
  properties: {
    game: {
      type: 'string',
      description:
        '目标游戏：游戏名称（中文名 / 原名 / 别名均可）或 vndb_id（如 v184）；工具会自动在游戏库中匹配',
    },
    keyword: {
      type: 'string',
      description:
        '显式指定搜索词（专辑名）；留空时自动使用该游戏在库中的名称搜索（优先用中文名，第一个没结果会自动换另一个再试）',
    },
    source: {
      type: 'string',
      enum: ['meting-api', 'netease'],
      description:
        '选择已启用的 meting-api（Meting SDK）或 netease（Enhanced API），省略时自动选择。导入时沿用搜索返回的 source。',
    },
  },
  required: ['game'],
} as const
