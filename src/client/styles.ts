export const PLUGIN_CSS = `
[data-dsh-collapsed-sidebar-status-mount] {
  display: inline-flex;
  align-items: center;
  flex: none;
  margin-inline-start: 4px;
  -webkit-app-region: no-drag;
}

[data-dsh-collapsed-sidebar-status-windows] {
  position: fixed;
  top: calc((var(--dsh-windows-titlebar-height, 38px) - 28px) / 2);
  left: 84px;
  z-index: 30;
  display: inline-flex;
  align-items: center;
  -webkit-app-region: no-drag;
}

[data-dsh-collapsed-sidebar-status-rail] {
  display: flex;
  justify-content: center;
  width: 100%;
  margin-top: 8px;
  flex: none;
}

.dsh-css-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 28px;
  padding: 0 8px;
  border: 0.5px solid transparent;
  border-radius: var(--dsw-radius-sm, 6px);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease, color 120ms ease;
}

.dsh-css-pill[data-layout='rail'] {
  flex-direction: column;
  width: 36px;
  height: auto;
  padding: 7px 4px;
  gap: 5px;
  border-radius: var(--dsw-radius-md, 8px);
}

.dsh-css-pill[data-open='true'] {
  background: var(--dsw-alias-interactive-bg-hover);
  border-color: transparent;
  color: var(--dsw-alias-label-primary);
}

@media (hover: hover) {
  .dsh-css-pill:not(.dsh-css-preview-dock):hover {
    background: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-primary);
  }
}

.dsh-css-pill:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 2px;
}

.dsh-css-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
}

.dsh-css-count {
  line-height: 1;
}

.dsh-css-pin-glyph {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  color: var(--dsw-alias-label-tertiary);
}

.dsh-css-popover {
  position: fixed;
  z-index: 1100;
  width: min(320px, calc(100vw - 24px));
  max-height: min(440px, calc(100vh - 24px));
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  padding: 6px;
  border: 0.5px solid var(--dsw-alias-border-l1);
  box-shadow: var(--dsw-elevation-prominent);
  --dsh-scrollbar-thumb: var(--dsw-alias-scrollbar-bg-l2);
  --dsh-scrollbar-thumb-hover: var(--dsw-alias-scrollbar-hover-l2);
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
}

.dsh-css-popover-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 4px 8px 6px;
  border-bottom: 0.5px solid var(--dsw-alias-border-l3);
  margin-bottom: 4px;
  flex: none;
}

.dsh-css-popover-title {
  font-size: 12px;
  font-weight: 600;
  color: var(--dsw-alias-label-secondary);
}

.dsh-css-popover-total {
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary);
  font-variant-numeric: tabular-nums;
}

.dsh-css-popover-scroll {
  overflow-y: auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.dsh-css-group {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.dsh-css-group + .dsh-css-group {
  margin-top: 4px;
  padding-top: 4px;
  border-top: 0.5px solid var(--dsw-alias-border-l3);
}

.dsh-css-group-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4px 8px 2px;
  font-size: 11px;
  font-weight: 500;
  color: var(--dsw-alias-label-tertiary);
}

.dsh-css-group-count {
  font-variant-numeric: tabular-nums;
}

.dsh-css-row-item {
  display: flex;
  align-items: center;
  gap: 4px;
  width: 100%;
  box-sizing: border-box;
  padding: 0 4px;
  border-radius: var(--dsw-radius-sm, 6px);
}

.dsh-css-row-item[data-current='true'] {
  background: var(--dsw-alias-interactive-bg-selected, var(--dsw-alias-interactive-bg-hover));
}

@media (hover: hover) {
  .dsh-css-row-item:hover {
    background: var(--dsw-alias-interactive-bg-hover);
  }
}

.dsh-css-row {
  display: flex;
  align-items: center;
  gap: 4px;
  flex: 1;
  min-width: 0;
  box-sizing: border-box;
  padding: 6px 4px 6px 0;
  border: none;
  border-radius: var(--dsw-radius-sm, 6px);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.dsh-css-row:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: -2px;
}

.dsh-css-row-dot {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  flex: none;
}

.dsh-css-unpin-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  padding: 0;
  border: none;
  border-radius: var(--dsw-radius-sm, 6px);
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  cursor: pointer;
  flex: none;
  transition: background-color 120ms ease, color 120ms ease, opacity 120ms ease;
}

.dsh-css-unpin-btn-trailing {
  color: var(--dsw-alias-label-caption);
}

.dsh-css-unpin-btn:disabled {
  opacity: 0.45;
  cursor: default;
}

@media (hover: hover) {
  .dsh-css-unpin-btn:not(:disabled):hover {
    background: var(--dsw-alias-interactive-bg-active, var(--dsw-alias-interactive-bg-hover));
    color: var(--dsw-alias-label-primary);
  }
}

.dsh-css-unpin-btn:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: -1px;
}

.dsh-css-row-body {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
  gap: 1px;
}

.dsh-css-row-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
  line-height: 18px;
  color: var(--dsw-alias-label-primary);
}

.dsh-css-row-workspace {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 11px;
  line-height: 15px;
  color: var(--dsw-alias-label-tertiary);
}

.dsh-css-row-meta {
  flex: none;
  font-size: 11px;
  line-height: 16px;
  color: var(--dsw-alias-label-tertiary);
  font-variant-numeric: tabular-nums;
}

.dsh-css-row-meta[data-state='warning'] {
  color: var(--dsw-alias-state-warn-label, var(--dsw-alias-state-warn-primary));
}

.dsh-css-popover-empty {
  padding: 16px 8px;
  text-align: center;
  font-size: 12px;
  color: var(--dsw-alias-label-tertiary);
}

@media (prefers-reduced-motion: reduce) {
  .dsh-css-pill,
  .dsh-css-unpin-btn {
    transition: none;
  }
}
`

export const SETTINGS_CSS = `
.dsh-css-settings-root {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  container-type: inline-size;
  color: var(--dsw-alias-label-primary);
}

[data-dsh-aggregate-member] .dsh-css-head {
  display: none;
}

.dsh-css-head {
  display: flex;
  align-items: baseline;
  gap: 10px;
}

.dsh-css-heading {
  margin: 0;
  font-size: 14px;
  line-height: 20px;
  font-weight: 500;
  color: var(--dsw-alias-label-primary);
}

.dsh-css-card-panel {
  display: flex;
  flex-direction: column;
  min-width: 0;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-lg, 16px);
  background: var(--dsw-alias-card-fill);
  overflow: hidden;
}

.dsh-css-preview-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 14px;
}

.dsh-css-preview-left {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  flex: 1;
  flex-wrap: wrap;
}

.dsh-css-preview-label {
  flex: none;
  font-size: 12px;
  font-weight: 500;
  color: var(--dsw-alias-label-tertiary);
  cursor: default;
}

.dsh-css-preview-chrome {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  flex-wrap: wrap;
}

.dsh-css-preview-opener {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  box-sizing: border-box;
  border-radius: var(--dsw-radius-sm, 8px);
  color: var(--dsw-alias-label-secondary);
  background: transparent;
  border: none;
  flex: none;
}

.dsh-css-preview-dock {
  padding: 0 2px;
  gap: 2px;
  min-width: 64px;
  cursor: default;
  border: 1px dashed transparent;
  background: transparent;
  transition: border-color 120ms ease, background-color 120ms ease;
}

.dsh-css-preview-dock[data-empty='true'],
.dsh-css-preview-dock[data-drag-target='true'] {
  border-color: var(--dsw-alias-border-l2);
}

.dsh-css-preview-dock[data-drop-active='true'] {
  border-color: var(--dsw-alias-state-business-primary);
  background: var(--dsw-alias-interactive-bg-hover);
}

.dsh-css-preview-empty {
  padding: 0 6px;
  font-size: 11.5px;
  color: var(--dsw-alias-label-caption, var(--dsw-alias-label-tertiary));
}

.dsh-css-dock-chip,
.dsh-css-hidden-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 22px;
  padding: 0 6px;
  border: none;
  border-radius: 5px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  cursor: grab;
  user-select: none;
  transition: background-color 120ms ease, opacity 120ms ease, color 120ms ease;
}

.dsh-css-dock-chip:active,
.dsh-css-hidden-chip:active {
  cursor: grabbing;
}

@media (hover: hover) {
  .dsh-css-dock-chip:hover,
  .dsh-css-hidden-chip:hover {
    background: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-primary);
  }
}

.dsh-css-dock-chip:focus-visible,
.dsh-css-hidden-chip:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 1px;
}

.dsh-css-dock-chip[data-dragging='true'],
.dsh-css-hidden-chip[data-dragging='true'] {
  opacity: 0.35;
}

.dsh-css-dock-chip[data-drop='before'] {
  box-shadow: inset 2px 0 0 0 var(--dsw-alias-state-business-primary);
}

.dsh-css-dock-chip[data-drop='after'] {
  box-shadow: inset -2px 0 0 0 var(--dsw-alias-state-business-primary);
}

.dsh-css-trash-zone {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  min-width: 28px;
  height: 28px;
  padding: 0 7px;
  box-sizing: border-box;
  border: 1px dashed var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-sm, 6px);
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  transition: border-color 120ms ease, background-color 120ms ease, color 120ms ease;
}

.dsh-css-trash-zone[data-drag-target='true'] {
  border-color: var(--dsw-alias-border-l1);
  color: var(--dsw-alias-label-secondary);
}

.dsh-css-trash-zone[data-drop-active='true'] {
  border-color: var(--dsw-alias-state-warn-primary);
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 10%, transparent);
  color: var(--dsw-alias-state-warn-primary);
}

.dsh-css-trash-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  cursor: default;
}

.dsh-css-hidden-chip {
  height: 20px;
  padding: 0 5px;
  opacity: 0.72;
  color: var(--dsw-alias-label-secondary);
}

@media (hover: hover) {
  .dsh-css-hidden-chip:hover {
    opacity: 1;
  }
}

.dsh-css-preview-control {
  display: inline-flex;
  flex: none;
  align-items: center;
}

.dsh-css-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  box-sizing: border-box;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-secondary);
  flex: none;
}

.dsh-css-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: 1;
  min-width: 0;
}

.dsh-css-setting-label {
  font-size: 13.5px;
  font-weight: 500;
  line-height: 20px;
  color: var(--dsw-alias-label-primary);
  cursor: pointer;
}

.dsh-css-setting-description {
  margin: 0;
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-tertiary);
  overflow-wrap: anywhere;
}

.dsh-css-switcher-row {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  padding: 12px 14px;
  border-top: 0.5px solid var(--dsw-alias-border-l2);
}

.dsh-css-control {
  display: inline-flex;
  flex: none;
  align-items: center;
}

@container (max-width: 440px) {
  .dsh-css-preview-bar,
  .dsh-css-switcher-row {
    flex-wrap: wrap;
    align-items: flex-start;
  }

  .dsh-css-preview-left {
    flex: 1 1 100%;
  }

  .dsh-css-copy {
    flex: 1 1 calc(100% - 44px);
  }

  .dsh-css-control {
    width: 100%;
    box-sizing: border-box;
    padding-inline-start: 44px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .dsh-css-preview-dock,
  .dsh-css-dock-chip,
  .dsh-css-hidden-chip,
  .dsh-css-trash-zone {
    transition: none;
  }
}
`
