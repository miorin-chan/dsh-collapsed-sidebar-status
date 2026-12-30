# Changelog

## 0.2.5 — 2026-12-30

- Support DSH 0.4.1 and align the installation range and build dependencies with this release line.

## 0.2.4 — 2026-12-29

- Adopt shared createPortal helper.

## 0.2.3 — 2026-12-28

- Show the reset button on the detail page as an icon with a tooltip.
- Use the shared device preference store for display settings and minify the client bundle.

## 0.2.2 — 2026-12-26

- Support the DSH 0.4.0 release line (including branded session ID record keys).
- Declare Atlas surface and landmark anchor metadata.

## 0.2.1 — 2026-12-22

- Noted on the detail page that these settings are saved only in the current browser or desktop app.
- Declare Atlas settings group and search keywords, shorten the plugin detail page, and align localized copy.

## 0.2.0 — 2026-12-21

- Moved the collapsed-sidebar status badge to the leftmost group on the right side
  of the conversation header (`conversation.session.header.utilities`, with blank Hero header fallback),
  freeing the left header title area.
- Replaced the anchored status popover with a centered host `Modal` coordinated by `@miorin/dsh-global-overlay`,
  supporting session jump, in-place unpin, and mutual exclusion with other managed dialogs.
- Removed cross-plugin watched-session and workspace-switcher bridges so collapsed status stays fully independent;
  exposed the native plugin switch to Atlas (`atlas/settings.json`).
- Refreshed light and dark documentation screenshots for the right-header badge and centered dialog.

## 0.1.3 — 2026-12-15

- Support the DSH 0.3.0 release line.
