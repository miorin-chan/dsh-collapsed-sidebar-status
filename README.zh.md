# 合起侧栏会话状态

[English](README.md)

左侧栏合起时在展开按钮旁显示非零会话状态与置顶计数（启用「常驻会话」时优先显示常驻总数），
点击可弹出分组列表快速跳转到对应会话。

- 在插件或聚合包详情页的预览条中拖动芯片可调整顺序或拖入废纸篓隐藏；若同时启用 `@miorin/dsh-workspace-switcher`，
  可切换点击计数时改用 `Mod+K` 弹窗。
- 自动适配桌面端标题栏、窄屏抽屉与 56 px Web 窄栏的顶部避让，无可显示计数时自动隐藏。

需要 DeepSeek Harness `0.2.2-rc.5` 或更新版本。可在 **列表模块化改良计划**（`@miorin/dsh-atlas-list`）中直接开启，
或在源码目录运行 `pnpm install` 后从 **插件 → 添加插件** 选择本目录（勿重复安装）。

## 界面截图

**快速跳转弹窗**

<picture> <source media="(prefers-color-scheme: dark)" srcset="docs/assets/screenshots/main-dark.png"> <img
width="275" alt="状态与置顶会话弹窗中的一条置顶对话" src="docs/assets/screenshots/main-light.png"> </picture>

**状态计数**

<picture> <source media="(prefers-color-scheme: dark)" srcset="docs/assets/screenshots/entry-dark.png">
<img width="42" alt="合起侧栏上的置顶会话计数" src="docs/assets/screenshots/entry-light.png"> </picture>

[项目文档](docs/README.md)
