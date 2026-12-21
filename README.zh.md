# 合起侧栏会话状态

[English](README.md)

左侧栏合起时在标题栏右侧按钮最左侧显示非零会话状态与置顶计数（需要处理、运行中、已完成、
置顶对话），点击后打开居中浮窗并快速跳转到对应会话。

- 在插件或聚合包详情页的预览条中拖动芯片可调整顺序，拖入废纸篓可隐藏对应分组。
- 活跃会话下直接挂载到 `conversation.session.header.utilities`，
  空白 Hero 页通过 `@miorin/dsh-sidebar-anchors` 渲染到右上角按钮最左侧，无可显示计数时自动隐藏。

适用于 DeepSeek Harness `>=0.3.0-alpha.1 <0.3.1-0`。
可独立安装 `@miorin/dsh-collapsed-sidebar-status`、通过 **模块模块化改良计划**（`@miorin/dsh-atlas-atlas`）按需启用，
或从 **插件 → 添加插件** 选择构建好的插件目录。

## 从源码构建

使用 Node.js 22.18 或更新版本和 pnpm。确保共享库位于 `../../packages/dsh-session-list`、
`../../packages/dsh-sidebar-anchors` 与 `../../packages/dsh-global-overlay`，在插件目录运行以下命令。

```sh
pnpm install --frozen-lockfile
```

构建时会打入 `@miorin/dsh-session-list` 的会话行、活动判定和设备偏好函数、
`@miorin/dsh-sidebar-anchors` 的标题栏锚点逻辑以及 `@miorin/dsh-global-overlay` 的浮窗协调逻辑，无需另装其他插件。
侧栏合起时普通列表快照会清空，因此状态条从完整会话目录计算数量。
侧边会话和子代理不单独列出，活跃子代理计入父会话的运行状态。

## 界面截图

**快速跳转浮窗**

<picture> <source media="(prefers-color-scheme: dark)" srcset="docs/assets/screenshots/main-dark.png"> <img
width="275" alt="状态与置顶会话浮窗中的一条置顶对话" src="docs/assets/screenshots/main-light.png"> </picture>

**状态计数**

<picture> <source media="(prefers-color-scheme: dark)" srcset="docs/assets/screenshots/entry-dark.png">
<img width="42" alt="合起侧栏标题栏右侧的置顶会话计数" src="docs/assets/screenshots/entry-light.png"> </picture>

[项目文档](docs/README.md)
