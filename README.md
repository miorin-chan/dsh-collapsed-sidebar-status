# Collapsed sidebar status

[简体中文](README.zh.md)

Shows non-zero session status counts (`Needs attention`, `Running`, `Completed`,
`Pinned`) at the leading edge of the right conversation header when the left sidebar is collapsed,
and opens a centered quick-jump dialog on click.

- In plugin details, drag chips inside the preview bar to reorder them or drop items into the trash tray to hide them.
- Mounts natively inside `conversation.session.header.utilities` on active conversations,
  falls back to the blank Hero header corner via `@miorin/dsh-sidebar-anchors`,
  and hides when no enabled count is non-zero.

Requires DeepSeek Harness `>=0.3.0-alpha.1 <0.3.1-0`.
Install `@miorin/dsh-collapsed-sidebar-status` on its own, enable it
from **Atlas Modular Improvement Plan** (`@miorin/dsh-atlas-atlas`), or select the built plugin directory
in **Plugins → Add plugin**.

## Building from source

Use Node.js 22.18 or newer and pnpm.
Keep the shared libraries at `../../packages/dsh-session-list`, `../../packages/dsh-sidebar-anchors`,
and `../../packages/dsh-global-overlay`, then install from the plugin directory.

```sh
pnpm install --frozen-lockfile
```

The build bundles the row, activity, and preference helpers from `@miorin/dsh-session-list`,
header anchor helpers from `@miorin/dsh-sidebar-anchors`, and modal coordination from `@miorin/dsh-global-overlay`.
No extra plugin is required.
When the sidebar collapses, its ordinary list snapshot clears, so counts use the full session catalog.
Side chats and subagents have no rows of their own.
A running subagent counts toward its parent’s activity.

## Screenshots

Click the count in the collapsed header to open the quick-jump dialog (Chinese UI).

**Quick-jump dialog**

<picture> <source media="(prefers-color-scheme: dark)" srcset="docs/assets/screenshots/main-dark.png"> <img
width="563" alt="Status dialog listing one pinned session" src="docs/assets/screenshots/main-light.png"> </picture>

**Status count**

<picture> <source media="(prefers-color-scheme: dark)" srcset="docs/assets/screenshots/entry-dark.png"> <img width="47"
alt="Collapsed header badge showing one pinned session" src="docs/assets/screenshots/entry-light.png"> </picture>

[Project documentation](docs/README.md)
