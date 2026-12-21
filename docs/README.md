# 项目文档

- [产品设计](../DESIGN.md)：问题定位、目标体验、边界与成功标准。

本插件用于在左侧栏合上时，在对话标题栏右侧最左组展示原生会话状态与置顶对话计数，并通过居中浮窗快速跳转。

## 使用说明

1. 合上左侧栏后，在对话页或空白新会话页标题栏右侧查看会话计数。
   计数只在非零时显示，默认顺序是置顶对话、运行中、需要处理、已完成。
2. 在插件详情页的预览条中直接拖动芯片排序、拖入废纸篓隐藏（拖回或点击恢复），悬停芯片查看简要说明。
3. 点击计数呼出居中 `Modal` 浮窗，支持 `ArrowUp` / `ArrowDown` / `Home` / `End` 与 `Escape` 键盘导航，
   点击任意会话行直接跳转，置顶会话支持行内取消置顶。

## 状态来源、锚点与浮窗

- **挂载位置**：普通对话页通过公开槽位 `conversation.session.header.utilities`（`order: -70`）挂载，
  由 `@miorin/dsh-sidebar-anchors` 的 `useSidebarCollapsed` 仅观测 `AppFrame` 折叠属性并排除右侧栏内嵌对话；
  空白新会话页（Hero）经 `shell.overlay` 的 `useBlankHeaderAnchor` 回退挂入 `[data-conversation-header-corner]` 左侧。
- **状态统计**：侧栏合起时，普通列表会清空 `ordinaryListScope`。
  状态条直接读取 `useSessions`、`useWorkspaces` 和可选的 `useSessionStatus`。
  [状态模型](../src/client/status-model.ts)只需遍历一次 `byId`，
  `@miorin/dsh-session-list/catalog` 的 `hasSessionRow` 排除缺失记录、侧边会话和子代理，并另行排除归档会话。
  浮窗通过同一模块的 `mainSessionId` 读取主视图实际打开的会话，查看子代理时不将其父会话标为当前会话。
- **活动优先级**：`@miorin/dsh-session-list/attention` 的 `sessionActivity` 提供等待类型、
  运行状态、活跃子代理数和未读标记。
  分组按[产品设计](../DESIGN.md)中的优先级跳过已隐藏的项；需要处理、运行中、已完成三组按更新时间倒序，
  同一时间按 ID 升序；置顶组沿用 `pinnedSessionIds` 中首次出现的顺序。
- **居中浮窗**：
  通过 `@miorin/dsh-global-overlay` 注册受管浮层 `dsh-collapsed-sidebar-status` 并使用 `OVERLAY_MODAL` 快捷键作用域，
  保证全局同一时刻只显示一个居中浮窗。

## 构建与校验

按[源码构建步骤](../README.zh.md#从源码构建)准备依赖。构建只内联用到的共享函数，
随包保留 [共享库许可证](../LICENSE.dsh-session-list) 与 [浮层许可证](../LICENSE.dsh-global-overlay)。
当前参考 `@deepseek-ai/dsh-client-ui-workspace` `0.3.0-rc.4`。
升级时核对 `src/client/tree.ts` 的会话筛选与活动判定，以及 `src/client/rows/Rows.tsx` 中 `sessionStatuses` 的优先级。

在插件目录运行 `npm test` 和 `npm run check`，后者需要 `DSH_INSTALL_DIR` 和 `DSH_NODE_EXECUTABLE`。
从工作区根目录运行 `node tools/new-dsh-plugin/cli.mts --check plugins/dsh-collapsed-sidebar-status`。
开发约定见 [AGENTS.md](../AGENTS.md) 与 [AGENTS.local.md](../AGENTS.local.md)。
