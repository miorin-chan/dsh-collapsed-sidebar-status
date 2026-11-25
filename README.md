# Collapsed sidebar status

[简体中文](README.zh.md)

Shows native session status counts beside the collapsed left-sidebar expand controls, with a quick-jump popover.

- Counts non-archived, non-subagent sessions using DSH's native precedence:
  1. **Needs attention** (`warning` dot): waiting for approval, plan review, or user answer.
  2. **Running** (`ongoing` spinner): active turn or running subagents.
  3. **Completed** (`done` dot): finished outside the active view and still unread.
- Displays only non-zero counts; hides completely when no session needs attention, is running,
  or has an unread completion.
- Adapts to macOS Desktop titlebars, narrow drawer headers, Windows custom captions, and the 56 px Web rail,
  while dynamically updating `--dsh-frame-leading-clearance` / `--dsh-windows-menu-start` so header titles stay clear.
- Clicking the badge opens a grouped popover listing those salient sessions and opens any selected session directly.
- When `@miorin/dsh-workspace-switcher` (Mod+K) is also active, the plugin detail page exposes a switch
  to open the Mod+K session switcher instead of the built-in popover.

Requires DeepSeek Harness `0.2.2-rc.5` or newer.
To install from a source checkout, run `npm ci` in this directory and select it in **Plugins → Add plugin**.
If you use **List Atlas** (`@miorin/dsh-atlas-list`), update that bundle instead of installing both.

[Project documentation](docs/README.md)
