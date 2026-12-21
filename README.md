# Collapsed sidebar status

[简体中文](README.zh.md)

Shows non-zero session status counts (`Needs attention`, `Running`, `Completed`, `Pinned`,
plus `Watched` when **Watched sessions** is active) beside the collapsed left-sidebar expand button,
and opens a grouped quick-jump popover on click.

- In plugin details, drag chips inside the preview bar to reorder them, drop items into the trash tray to hide them,
  or switch clicks to open the `@miorin/dsh-workspace-switcher` (`Mod+K`) dialog when installed.
- Adapts header clearances automatically across Desktop titlebars, narrow drawers, and the 56 px Web rail,
  and hides when no enabled count is non-zero.

Requires DeepSeek Harness `>=0.3.0-alpha.1 <0.3.1-0`.
Install `@miorin/dsh-collapsed-sidebar-status` on its own, enable it
from **Atlas Modular Improvement Plan** (`@miorin/dsh-atlas-atlas`), or select the built plugin directory
in **Plugins → Add plugin**.

## Building from source

Use Node.js 22.18 or newer and pnpm.
Keep the shared library at `../../packages/dsh-session-list` and run both commands from the plugin directory.

```sh
pnpm --dir ../../packages/dsh-session-list install --frozen-lockfile
pnpm install --frozen-lockfile
```

The build bundles the row, activity and preference helpers from `@miorin/dsh-session-list`.
No extra plugin is required. When the sidebar collapses, its ordinary list snapshot clears,
so counts use the full session catalog and a separate watched summary.
Side chats and subagents have no rows of their own.
A running subagent counts toward its parent’s activity.

## Screenshots

Click the count on the collapsed sidebar to open the quick-jump list (Chinese UI).

**Quick-jump popover**

<picture> <source media="(prefers-color-scheme: dark)" srcset="docs/assets/screenshots/main-dark.png"> <img
width="275" alt="Status popover listing one pinned session" src="docs/assets/screenshots/main-light.png"> </picture>

**Status count**

<picture> <source media="(prefers-color-scheme: dark)" srcset="docs/assets/screenshots/entry-dark.png"> <img width="42"
alt="Collapsed sidebar badge showing one pinned session" src="docs/assets/screenshots/entry-light.png"> </picture>

[Project documentation](docs/README.md)
