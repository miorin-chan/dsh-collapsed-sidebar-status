# 合起侧栏会话状态

[English](README.md)

左侧栏合起时在展开按钮旁显示非零会话状态与置顶计数（启用「常驻会话」时优先显示常驻总数），
点击可弹出分组列表快速跳转到对应会话。

- 在插件或聚合包详情页的预览条中拖动芯片可调整顺序或拖入废纸篓隐藏；若同时启用 `@miorin/dsh-workspace-switcher`，
  可切换点击计数时改用 `Mod+K` 弹窗。
- 自动适配桌面端标题栏、窄屏抽屉与 56 px Web 窄栏的顶部避让，无可显示计数时自动隐藏。

适用于 DeepSeek Harness `>=0.3.0-alpha.1 <0.3.1-0`。
可独立安装 `@miorin/dsh-collapsed-sidebar-status`、通过 **模块模块化改良计划**（`@miorin/dsh-atlas-atlas`）按需启用，
或从 **插件 → 添加插件** 选择构建好的插件目录。

## 从源码构建

使用 Node.js 22.18 或更新版本和 pnpm。
将共享库放在 `../../packages/dsh-session-list`，在插件目录依次运行以下命令。

```sh
pnpm --dir ../../packages/dsh-session-list install --frozen-lockfile
pnpm install --frozen-lockfile
```

构建时会打入 `@miorin/dsh-session-list` 的会话行、活动判定和设备偏好函数，无需另装插件。
侧栏合起时普通列表快照会清空，因此状态条从完整会话目录和独立的常驻摘要计算数量。
侧边会话和子代理不单独列出，活跃子代理计入父会话的运行状态。

## 界面截图

**快速跳转弹窗**

<picture> <source media="(prefers-color-scheme: dark)" srcset="docs/assets/screenshots/main-dark.png"> <img
width="275" alt="状态与置顶会话弹窗中的一条置顶对话" src="docs/assets/screenshots/main-light.png"> </picture>

**状态计数**

<picture> <source media="(prefers-color-scheme: dark)" srcset="docs/assets/screenshots/entry-dark.png">
<img width="42" alt="合起侧栏上的置顶会话计数" src="docs/assets/screenshots/entry-light.png"> </picture>

[项目文档](docs/README.md)
