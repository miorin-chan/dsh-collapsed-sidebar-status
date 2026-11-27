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

## 实现与校验

- 状态归类与优先级对齐 `@deepseek-ai/dsh-client-ui-workspace` `0.2.2-rc.5` 的 `sessionStatuses`，
  置顶列表顺序对齐原生 `pinnedSessionIds`。
- 常驻插件通过现有 `shell.overlay` 登记公开只读 `watchedSummary`，包含按常驻顺序排列的有效会话 ID 与手表模式。
  缩略条随登记增删而订阅或解绑，不读取其他插件的本地存储。
  常驻与原生状态各自计数，弹窗总数按会话去重。
- 构建、类型与版本检查：`npm test`、`npm run check`（需配置 `DSH_INSTALL_DIR` 与 `DSH_NODE_EXECUTABLE`）
  以及仓库根目录的 `node tools/new-dsh-plugin/cli.mts --check plugins/dsh-collapsed-sidebar-status`。
- 开发约定见 [AGENTS.md](../AGENTS.md) 与 [AGENTS.local.md](../AGENTS.local.md)。
