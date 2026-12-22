# AGENT.md — 词潮 Token Tide

只读的 DSH Web 用量热力图。当前版本 **0.3.1**，包名 `@yuanarcsin/dsh-token-tide`。运行文件只有 `lib/` 四个 JS 与 `locale/`；没有构建步骤。README 面向用户，本文件只记录维护约束。

## 产品边界

- 只读：不写会话、不发模型请求、不注册工具或提示词。Host 仅监听 `session/event`、读日志并写自己的缓存。
- 估算不是账单：`activeMs` 按同会话相邻事件间隔 ≤5 分钟估算，跨午夜拆分，单日封顶 24h；`costCny` 用 `lib/usage.js` 的固定参考价（元/百万 token：输入 2、输出 8、缓存读 0.2、缓存写 2），模型/provider 不区分。
- **币种**：中文显示 `¥`；英文界面固定按 `lib/client.js` 的 `CNY_PER_USD = 7.2` 把同一份 CNY 估算换算为 `$`，不要只换符号或接实时汇率。`fmtCost(n, dict)` / `fmtCostCompact(n, dict)` 负责显示。
- **顶部标题区**：`thm_mast` 左侧是图标与 `brandSub`（「计量DeepSeek Harness中的token用量。」/ `Measures token usage inside DeepSeek Harness.`），右侧是刷新按钮。保留这段描述，但不要扩展为多行介绍。
- **指标卡**：顶部四张卡均不显示解释小字；日均只显示 `fmtTokenCount(average, dict)`，不带 `tokens` 后缀。不要恢复 `dailyAverageHint`、`thm_statHint`、`tokens` 后缀或 `activeDaysHint`。
- 指标顺序：顶部等效消费 → 累计 token → 日均用量 → 使用时长；底部一条摘要：峰值日 → 活跃天数 → 最常用模型。顶部其余卡不显示解释小字。
- 首页是新会话纯装饰背景：`HeroTide` 只画 `RollingYearBackdrop`（aria-hidden SVG），12 个自然月、终点为最新有用量的月份，无焦点/悬浮/指针交互。
- 简化约束：不恢复旧版设置/迁移脚本、`/api/token-tide/config`、旧截图 docs、截图/临时诊断脚本、`TokenHeatmap*` 兼容别名。热力图单日浮层不再显示模型占比，长模型名用省略号 + title，不做跑马灯测量。

## 本机运行与验证

- 真实验收用隔离 `DSH_HOME` 与临时 profile（例如 `D:/temp/tide-preview-home`），链接本仓库、复制少量会话渲染；不要动真实 profile 或读 cookie。隔离预览结束后关闭服务并清理。
- `npm run check`：四个 `lib/*.js` 的语法检查。
- `npm test`：`identity-smoke`、`smoke`、`settings-smoke`、`rc1-session-smoke`、`cache-reload-smoke`。客户端测试依赖真实 `react@18.3.1` / `react-dom@18.3.1`，若缺失可 `npm install --no-save --no-package-lock react@18.3.1 react-dom@18.3.1`。
- `npm pack --dry-run --json` 确认包内只有 `lib/`、`locale/`、`cordis.patch.yml`、`README.md`、`LICENSE`、`package.json`。

## 关键实现

- **Host（`lib/index.js`）**：`Config` 六字段全部 `.volatile()`（`colorScheme` `defaultView` `language` `showOnHome` `showInLeftSidebar` `showInRightSidebar`）。`inject = ["webServer","sessions","sessionPersistence"]`。只注册 `GET /api/token-tide/usage`（回环）并保留对非回环、非 GET 请求的拒绝。
- 缓存 `CACHE_VERSION = 3`，按 `DSH_HOME` 路径分桶保存到 `cachePromises` / `cache.saveQueue`。每个 cache 带内存字段 `usage` 与 `dirty`：无变化请求直接返回 `cache.usage`，不重写磁盘；仅 dirty 时串行原子写。修改折叠形状时同步 `serializeSession`/`parseSession`/`resetFold` 并 bump 版本。
- live 折叠 `foldLiveSession` 与 `session/event` 都更新 `cache.usage = null`、`cache.dirty = true`；请求时 `collectUsage` 是同步点。fork 切点 live 用 `inheritedEventCount`，stored 用最后 `session/end-seed {inherited:true}` 的 seq+1。
- **Client（`lib/client.js`）**：`window.__ModuleLoader__.load` 工厂，无外部依赖；CSS 全用 `.thm_`，颜色读 DSH token，热图色板除外。`COLOR_SCHEMES` 六套。
- Store：`configStore` 包装 `ctx.configForms.get("token-tide")`，支持 6 字段的 sanitize 与乐观回显；`usageSnapshot` 保存 `{data, analysis}`，`buildDayDetails(data.days, now)` 只在新数据到来时折叠一次，`analysis.rollingGrid` 供 Hero 复用。`refreshUsage` 单飞；首次订阅或超过 5 分钟才自动请求，轮询 5 分钟，`visibilitychange` 刷新。
- 网格：`buildWeeks` 统一生成年/月/滚动全年；grid 带 `firstKey`/`lastKey` 供 O(1) 判断。`YearGrid` / `MonthCalendar` / `Legend` / `RollingYearBackdrop` 都是 `React.memo`；`TideDashboard` 用 `useMemo` 缓存分析、年/月网格。`RollingYearBackdrop` 必须显式接收 `locale`，否则 memo 会让切语言后的首页月份/星期不刷新。
- 浮层：`useDayTooltip` 采用容器事件委托（`.thm_gridWrap` 的 `onMouseOver/onMouseLeave/onFocus/onBlur/onKeyDown`），网格只输出 `data-day`，无逐格闭包。`CellTooltip` 用 `react-dom.createPortal` 挂 body，做视口夹取；模型行只显示名称与用量。
- 语言：`language: auto|zh|en`；`apply` 的字典 effect 同时订阅 `configStore` 与 `ctx.locale`，把 `{zh,en}` 两槽映射到当前有效语言重注册 `NS = "tokenTide"`，卸载释放订阅。`uiDict()` 给网格/日期/单位和 `fmtCost` 提供当前字典。
- 位置开关真实注册/反注册：左栏 `sidebar.panellist` + `main` 成对；右栏 `sidebarRightTabs.register` 的 tab type + guide + `sidebar.right.pane.tab` 随 `showInRightSidebar` 增删，关闭或 HMR 卸载时先 `closeIn` 自有 tab。**所有返回的 disposer 必须由本插件 `ctx.effect` 持有**，否则页面级 HMR 后右栏 registry 残留导致 duplicate-id/kind。保留 effect 标签 `"token-tide: right sidebar lifecycle"` 与 `ctx.effect(() => ctx.sidebarRightTabs.register` / `ctx.effect(() => ctx.slots.inject("sidebar.right.pane.tab"` 形式。
- 身份锚点：客户端 `NS="tokenTide"`、`SETTINGS_NS=PANEL_ID=RIGHT_KIND="token-tide"`、`RIGHT_TAB_ID="@yuanarcsin/dsh-token-tide/rightbar"`；设置 `settings.section` order 60，会话 `conversation.view` order 15，首页 dock order 10，左侧栏 order 2。README 只保留一个上游致谢，LICENSE 保留原版权行。

## 修改后检查

改 UI/配置/语言：更新 `scripts/smoke.mjs` 的格式与语言断言、`identity-smoke.mjs` 的元数据/README 约束，并跑全套测试。改 Host 缓存/折叠：跑 `cache-reload-smoke` 与 `rc1-session-smoke`，确认空闲不写盘、增量不重算。改布局或 slot：在隔离预览真实页面检查设置、左/会话/右三入口、hover/focus 浮层、语言切换、右栏 HMR 重载，再提交。
