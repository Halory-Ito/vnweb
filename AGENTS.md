# 接受和完成任务

每一次收到任务后，都要叫我一声“御主”

跳过`Vitest`测试
比较小的页面样式、动效或交互类浏览器实测任务交由用户自行验收，Agent 仅完成代码修改与静态检查（如 `tsc`、`oxlint`、`oxfmt`），不再主动调用浏览器代理或 Playwright 做实测（除非用户明确要求）

# 架构原则

- 单个组件文件不超过 200 行
- 超过 150 行时考虑拆分为子组件
- 业务逻辑用自定义 hook 抽离，组件只做渲染

# 依赖管理

- 添加新依赖前，先确认现在依赖能否实现功能
- 优先使用原生 API 和项目已有的库

# 样式风格

- 页面顶部工具栏与游戏库对齐，顶部间距统一为 `pt-3 sm:pt-4`，按钮、搜索框和对应骨架屏高度统一为 `h-9`。
- 不要使用bilibili、youtube的官方播放器实现视频播放功能
- 优先使用 shadcn ui 中已有组件
- 优先使用 outlined 风格
- 如需要自定义组件，需要使用 tailwind css v4 语法来编写样式
- 避免卡片组件内又嵌套一层卡片组件
- 避免在组件中增加`secondary`内容（即不要提示信息），保持组件内容简洁
- 每一次对页面进行改动时，务必要注意使用响应式布局，并且样式风格要和已有的代码保持一致
- 全局字体统一使用外观设置中自定义的字体（`--app-font-family`），不要在组件中通过 `font-mono`、`font-sans`、`font-serif` 等类区分等宽/衬线/无衬线字体（字体预览区除外）
- 开发时要注意处理错误边界，并且要保证页面的渲染性能，不要出现一个小地方发生了变化而导致整个页面重新渲染
- 设置组件的样式之前，先去设置模块中是否开启了用户自定义样式，例如卡片圆角值，则优先使用用户自定义的

# API 层

- 客户端请求统一封装，分两层：
  - 跨模块共用的领域请求放在根级 `api/`（`@/api`），按域拆分文件（如 `api/game.ts`、`api/quote.ts`、`api/ost.ts`），由 `api/index.ts` 统一出口
  - 仅本模块使用的请求放在 `features/xxx/xxx-api.ts`，由模块 `index.ts(x)` 出口
- 请求涉及的领域类型放在根级 `types/`（`@/types`），按域拆分文件并由 `types/index.ts` 出口；仅模块内部使用的类型可留在模块内
- 所有 API 请求通过 `app/api`下的模块发起（`route.ts` 提供服务端实现）
- 使用项目封装的 `api`实例发起请求（`lib/request-utils.ts`）
- 不要组件中直接调用 `fetch`，统一经 react-query 调用 `@/api` 或 `features/xxx/xxx-api`
- 使用`axios`示例发送请求的时候，一律采用类似格式：

```ts
export function actionObjectApi() {
  return api.request({
    method: 'method',
    url: 'url',
  })
}
```

# 项目目录

- `api`：根级跨模块共用请求层，按域拆分（`game`、`character`、`quote`、`ost`、`pv`、`collection` 等），入口 `index.ts`
- `types`：根级跨模块共用类型层，按域拆分，入口 `index.ts`
- `features`：按照模块进行分类，每一个模块包含：
  - `hooks`
  - `components`
  - `data`
  - `views`
  - `lib`（模块内工具与常量）
  - `index.ts(x)`

# 其他

- 组件的边框需要参考系统的设置中的“无边框”开关的状态
- 尽量用触底加载（用Tanstack Query的useInfinityQuery实现），而不是分页组件

# 开发计划

见 `plan.md`，每完成一个功能，就要在`plan.md`上打勾

# 错误修复

如果遇到修复错误的任务，优先查看 `errors.md`，每修复一个错误，就要将该错误从`errors.md`中删除

# 文档风格

采用工程文档的风格


<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
