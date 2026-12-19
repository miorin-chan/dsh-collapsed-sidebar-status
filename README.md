# Collapsed sidebar status

[简体中文](README.zh.md)

Shows non-zero session status counts (`Needs attention`, `Running`, `Completed`, `Pinned`,
plus `Watched` when **Watched sessions** is active) beside the collapsed left-sidebar expand button,
and opens a grouped quick-jump popover on click.

- In plugin details, drag chips inside the preview bar to reorder them, drop items into the trash tray to hide them,
  or switch clicks to open the `@miorin/dsh-workspace-switcher` (`Mod+K`) dialog when installed.
- Adapts header clearances automatically across Desktop titlebars, narrow drawers, and the 56 px Web rail,
  and hides when no enabled count is non-zero.

Requires DeepSeek Harness `0.2.2-rc.5` or newer.
Enable **Collapsed sidebar status** in **List Modular Improvement Plan** (`@miorin/dsh-atlas-list`),
or run `pnpm install` in this directory and select it in **Plugins → Add plugin** (never install both).

## Screenshots

Click the count on the collapsed sidebar to open the quick-jump list (Chinese UI).

**Quick-jump popover**

<picture> <source media="(prefers-color-scheme: dark)" srcset="docs/assets/screenshots/main-dark.png"> <img
width="275" alt="Status popover listing one pinned session" src="docs/assets/screenshots/main-light.png"> </picture>

**Status count**

<picture> <source media="(prefers-color-scheme: dark)" srcset="docs/assets/screenshots/entry-dark.png"> <img width="42"
alt="Collapsed sidebar badge showing one pinned session" src="docs/assets/screenshots/entry-light.png"> </picture>

[Project documentation](docs/README.md)
