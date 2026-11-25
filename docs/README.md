# 项目文档

本插件用于在左侧栏合上时展示原生会话状态与置顶对话计数，并提供快速跳转弹窗。

## 使用说明

1. 合上左侧栏后，在展开按钮旁查看非零计数（默认顺序：置顶对话 → 运行中 → 需要处理 → 已完成）。
2. 在插件详情页（或所属列表 Atlas 详情页）中通过预览条、拖拽/上下箭头和开关自定义显示项目与顺序。
3. 点击计数打开内置弹窗，支持 `ArrowUp` / `ArrowDown` / `Home` / `End` 与 `Escape` 键盘导航，点击任意会话行直接跳转。
4. 若同时安装了 `@miorin/dsh-workspace-switcher`（Mod+K 插件），详情页会出现「点击状态计数时打开 Mod+K 弹窗」开关，
   开启后可直接改用该弹窗。

## 实现与校验

- 状态归类与优先级对齐 `@deepseek-ai/dsh-client-ui-workspace` `0.2.2-rc.5` 的 `sessionStatuses`，
  置顶列表顺序对齐原生 `pinnedSessionIds`。
- 构建、类型与版本检查：`npm test`、`npm run check`（需配置 `DSH_INSTALL_DIR` 与 `DSH_NODE_EXECUTABLE`）
  以及仓库根目录的 `node tools/new-dsh-plugin/cli.mts --check plugins/dsh-collapsed-sidebar-status`。
- 开发约定见 [AGENTS.md](../AGENTS.md) 与 [AGENTS.local.md](../AGENTS.local.md)。
