# 词潮 · Token Tide

> 把每天的 token 用量，看成一条有涨有落的潮线。

**Token Tide**（中文名：**词潮**）是一个只读的 DeepSeek Harness Web 用量热力图插件。没有构建步骤，源码就是运行文件。

## 功能

- **新会话首页**：空白会话的输入框下方显示一张淡色全年背景，覆盖截至最新有用量月份的 12 个自然月。纯装饰 SVG，无卡片、边框、焦点、悬浮或提示。
- **三个入口共享一份数据**：左侧栏主页面、会话顶部「词潮」标签、右侧栏指南卡与紧凑标签页。前两处位置可在设置里开关；会话标签始终保留。
- **精简仪表盘**：顶部左侧是图标与描述「计量DeepSeek Harness中的token用量。」，右侧是刷新按钮；四项指标为等效消费、累计 token、日均用量、使用时长，均不附解释小字。底部一条摘要显示峰值日、活跃天数和最常用模型；日均值不带 `tokens` 单位。
- **热力图**：可切换年 / 月，前后翻页，六套配色。悬停或键盘聚焦某一天可看单日明细：token 总量、分桶、使用时长、等效消费与分模型用量；方向键移动，Esc 收起。右侧栏年视图会裁掉首尾空白周。
- **设置**：插件语言（跟随系统 / 中文 / English）、三处位置开关、配色、详情默认视图。切换语言同时切换文案、日期、数字单位和金额币种。
- **刷新**：每 5 分钟自动刷新；窗口重新可见时刷新；右上角按钮可手动刷新。

## 统计口径

- **Token**：每条用量样本取 `input + output + cacheRead + cacheWrite`（不含 `reasoningTokens`）。同一 `(turn, step)` 的重复样本按最后一次替换；fork 子会话继承的前缀不重复计入。
- **日均用量**：`round(累计 token / 有记录的天数)`。「有记录的天」指 token 大于 0 或当天有活跃时长的自然日。
- **使用时长（近似）**：同一会话相邻事件间隔不超过 5 分钟的部分计入，跨本地午夜拆分，单日合计封顶 24 小时。
- **等效消费（估算）**：所有模型共用固定人民币参考价（元 / 百万 token）：输入 2、输出 8、缓存读 0.2、缓存写 2。中文界面显示 `¥`；英文界面按固定 `1 USD = 7.20 CNY` 换算后显示 `$`，不读取实时汇率或账户余额，也不是账单。参考价定义在 `lib/usage.js`，换算常量在 `lib/client.js`。

## 只读边界

不写会话日志、不发模型请求、不注册工具或提示词，只监听事件做汇总并写自己的缓存。缓存位于 `<DSH_HOME>/storages/token-tide-cache.json`。唯一的回环接口是 `GET /api/token-tide/usage`；设置通过 DSH 的 `Config` / `configForms` 读写。

## 性能

- Host 按会话增量折叠事件；未变化的请求直接复用上次汇总结果，不重写缓存文件。
- 浏览器端只在快照或配置变化时折叠日汇总与网格；整张热力图只在年度/月份/焦点键变化时重绘。悬浮由一个容器事件委托处理，不给 365 个格子分别创建回调；提示层不测量跑马灯，也不渲染占比列。

## 开发与验证

需要 Node `^22.19.0 || >=24.0.0`。测试里的客户端 smoke 会加载真实 React / ReactDOM：

```powershell
npm ci
npm install --no-save --no-audit --no-fund --no-package-lock react@18.3.1 react-dom@18.3.1
npm run check
npm test
npm pack --dry-run --json
```

`npm test` 包含五组脚本：身份与元数据、配置/聚合/格式化/网格/语言/注册生命周期/路由、Host 设置 schema、rc.1 会话形态与实时事件、缓存跨重启与增量折叠（含空闲不写盘断言）。

目录：`lib/index.js`（Host 汇总、缓存、路由）、`lib/usage.js`（纯折叠与参考价）、`lib/config.js`（配置默认值）、`lib/client.js`（界面、Store、slot 注册）、`locale/`（插件清单名称与描述）、`scripts/`（五组 smoke）。

## 致谢

感谢 [KIDLi1412/dsh-token-heatmap](https://github.com/KIDLi1412/dsh-token-heatmap)：词潮的设计与实现基础来自这个项目，原始 MIT 许可与版权声明保留在 [LICENSE](LICENSE)。

## English

**Token Tide** is a lean, read-only DeepSeek Harness usage heatmap. A faint rolling-year SVG sits behind the new-session composer; full dashboards open from the left sidebar, the conversation tab, or the right sidebar. Each dashboard header shows a mark, the line "Measures token usage inside DeepSeek Harness.", and a refresh button; none of the four top metric cards carries a sub-caption. Settings control language (follow system, 中文, English), placement, palette, and the default detail view. Chinese readouts use 万/亿 and `¥`; English readouts use k/m/b and convert the illustrative CNY reference estimate to USD at the fixed rate of 7.20 CNY per dollar. Daily average is `round(total tokens / recorded days)` and is shown without a `tokens` suffix. Token, duration, and spend definitions are estimates, not a bill, and the plugin never writes sessions or steers the agent.

With thanks to [KIDLi1412/dsh-token-heatmap](https://github.com/KIDLi1412/dsh-token-heatmap). MIT licensed.
