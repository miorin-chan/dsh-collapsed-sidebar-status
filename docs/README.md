# 项目文档

本插件用于在左侧栏合上时展示原生会话状态计数并提供快速跳转弹窗。

## 使用说明

1. 合上左侧栏后，在展开按钮旁查看非零的状态计数（需要处理 / 运行中 / 已完成）。
2. 点击计数打开内置弹窗，支持 `ArrowUp` / `ArrowDown` / `Home` / `End` 与 `Escape` 键盘导航，点击任意会话行直接跳转。
3. 若同时安装了 `@miorin/dsh-workspace-switcher`（Mod+K 插件），
   在插件详情页（或所属列表 Atlas 详情页）开启「点击状态计数时打开 Mod+K 弹窗」即可改用该弹窗。

## 实现与校验

- 状态归类与优先级对齐 `@deepseek-ai/dsh-client-ui-workspace` `0.2.2-rc.5` 的 `sessionStatuses`。
- 构建、类型与版本检查：`npm test`、`npm run check`（需配置 `DSH_INSTALL_DIR` 与 `DSH_NODE_EXECUTABLE`）
  以及仓库根目录的 `node tools/new-dsh-plugin/cli.mts --check plugins/dsh-collapsed-sidebar-status`。
- 开发约定见 [AGENTS.md](../AGENTS.md) 与 [AGENTS.local.md](../AGENTS.local.md)。
