# Collapsed sidebar status

[简体中文](README.zh.md)

Shows native session status and pinned conversation counts beside the collapsed left-sidebar expand controls,
with a quick-jump popover.

- Counts non-archived, non-subagent sessions using DSH's native precedence:
  1. **Needs attention** (`warning` dot): waiting for approval, plan review, or user answer.
  2. **Running** (`ongoing` spinner): active turn or running subagents.
  3. **Completed** (`done` dot): finished outside the active view and still unread.
  4. **Pinned** (`pin` glyph): pinned conversations kept ready at hand.
- With **Watched sessions** enabled, its non-zero total appears first, using an eye or a watch according to Watch Mode.
- All categories appear only when enabled and non-zero.
  The badge hides when there are no counts to show.
- Adapts to macOS Desktop titlebars, narrow drawer headers, Windows custom captions, and the 56 px Web rail,
  while dynamically updating `--dsh-frame-leading-clearance` / `--dsh-windows-menu-start` so header titles stay clear.
- Clicking the badge opens a grouped popover listing those sessions in your chosen order
  and opens any selected session directly.
- In plugin details, drag chips directly inside the compact preview bar to reorder them, drop unwanted items
  into the trash tray to hide them (drag back or click to restore), hover any chip for a brief explanation,
  and—when `@miorin/dsh-workspace-switcher` (Mod+K) is active—optionally open the Mod+K switcher instead.

Requires DeepSeek Harness `0.2.2-rc.5` or newer.
To install from a source checkout, run `npm ci` in this directory and select it in **Plugins → Add plugin**.
If you use **List Atlas** (`@miorin/dsh-atlas-list`), update that bundle instead of installing both.

[Project documentation](docs/README.md)

## Screenshots

Click the count on the collapsed sidebar to open the session quick-jump list.
The screenshots show the Chinese interface.

| | Light | Dark |
| --- | --- | --- |
| Quick-jump popover | ![Status popover listing one pinned session (light theme)](docs/assets/screenshots/main-light.png) | ![Status popover listing one pinned session (dark theme)](docs/assets/screenshots/main-dark.png) |
| Status count | ![Collapsed sidebar badge showing one pinned session (light theme)](docs/assets/screenshots/entry-light.png) | ![Collapsed sidebar badge showing one pinned session (dark theme)](docs/assets/screenshots/entry-dark.png) |
