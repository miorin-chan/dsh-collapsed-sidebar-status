# 项目文档

- [产品设计](../DESIGN.md)：问题定位、目标体验、边界与成功标准。

本插件用于在左侧栏合上时展示原生会话状态与置顶对话计数，并提供快速跳转弹窗。

## 使用说明

1. 合上左侧栏后，在展开按钮旁查看会话计数。
   启用「常驻会话」时，非零的常驻总数固定显示在最前面。
   其他计数只在非零时显示，默认顺序是置顶对话、运行中、需要处理、已完成。
2. 在插件详情页（或所属列表 Atlas 详情页）的预览条中直接拖动芯片排序、拖入废纸篓隐藏（拖回或点击恢复），
   悬停芯片查看简要说明。
3. 点击计数打开内置弹窗，支持 `ArrowUp` / `ArrowDown` / `Home` / `End` 与 `Escape` 键盘导航，点击任意会话行直接跳转。
4. 若同时安装了 `@miorin/dsh-workspace-switcher`（Mod+K 插件），详情页会出现「点击状态计数时打开 Mod+K 弹窗」开关，
   开启后可直接改用该弹窗。

## 状态来源与分组

侧栏合起时，普通列表会清空 `ordinaryListScope`。
状态条直接读取 `useSessions`、`useWorkspaces` 和可选的 `useSessionStatus`。
[状态模型](../src/client/status-model.ts)只需遍历一次 `byId`。
每个 ID 在其中只有一条记录，包括未列入 `ids` 的会话。
`@miorin/dsh-session-list/catalog` 的 `hasSessionRow` 排除缺失记录、侧边会话和子代理。
状态条另行排除归档会话。空白会话仍可按状态或置顶计数，但不计入常驻。
弹窗通过同一模块的 `mainSessionId` 读取主视图实际打开的会话。
查看子代理时，弹窗不会将其父会话标为当前会话。

`@miorin/dsh-session-list/attention` 的 `sessionActivity` 提供等待类型、运行状态、活跃子代理数和未读标记。
运行状态包含子代理活动，实时状态优先于目录值，缺少实时状态时回退到目录。
分组按[产品设计](../DESIGN.md)中的优先级跳过已隐藏的项。
例如隐藏「运行中」后，运行中且未读的置顶会话可落入「已完成」，再隐藏「已完成」则落入「置顶对话」。
需要处理、运行中、已完成三组按更新时间倒序，同一时间按 ID 升序。
置顶组沿用 `pinnedSessionIds` 中首次出现的顺序。

[常驻摘要](../src/client/watched-bridge.ts)来自常驻插件在 `shell.overlay` 公开的只读 `watchedSummary`。
状态条随登记增删而订阅或解绑，不读取其他插件的本地存储。
常驻组保留提供方顺序和手表模式，独立于四个状态开关。
弹窗总数按会话去重。

点击计数是否打开快捷搜索由本插件和场景设置共同读写。
`@miorin/dsh-session-list/preferences` 保留原有设备偏好键。
存储不可用时，本页仍立即生效，保存函数返回失败。

## 构建与校验

按[源码构建步骤](../README.zh.md#从源码构建)准备依赖。
构建只内联用到的共享函数，随包保留 [共享库许可证](../LICENSE.dsh-session-list)。
当前参考 `@deepseek-ai/dsh-client-ui-workspace` `0.3.0-rc.4`。
升级时核对 `src/client/tree.ts` 的会话筛选与活动判定，以及 `src/client/rows/Rows.tsx` 中 `sessionStatuses` 的优先级。

在插件目录运行 `npm test` 和 `npm run check`，后者需要 `DSH_INSTALL_DIR` 和 `DSH_NODE_EXECUTABLE`。
从工作区根目录运行 `node tools/new-dsh-plugin/cli.mts --check plugins/dsh-collapsed-sidebar-status`。
开发约定见 [AGENTS.md](../AGENTS.md) 与 [AGENTS.local.md](../AGENTS.local.md)。
