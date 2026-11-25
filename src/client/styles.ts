export const PLUGIN_CSS = `
[data-dsh-collapsed-sidebar-status-mount] {
  display: inline-flex;
  align-items: center;
  flex: none;
  margin-inline-start: 8px;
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
  padding: 0 9px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-sm, 6px);
  background: var(--dsw-alias-bg-layer-1);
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
  border-color: var(--dsw-alias-border-l1);
  color: var(--dsw-alias-label-primary);
}

@media (hover: hover) {
  .dsh-css-pill:hover {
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

.dsh-css-row-pin {
  flex: none;
  color: var(--dsw-alias-label-caption);
  margin-inline-start: 2px;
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

.dsh-css-row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  box-sizing: border-box;
  padding: 6px 8px;
  border: none;
  border-radius: var(--dsw-radius-sm, 6px);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.dsh-css-row[data-current='true'] {
  background: var(--dsw-alias-interactive-bg-selected, var(--dsw-alias-interactive-bg-hover));
}

@media (hover: hover) {
  .dsh-css-row:hover {
    background: var(--dsw-alias-interactive-bg-hover);
  }
}

.dsh-css-row:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: -2px;
  background: var(--dsw-alias-interactive-bg-hover);
}

.dsh-css-row-dot {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 14px;
  height: 14px;
  flex: none;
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
  .dsh-css-pill {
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
  padding: 14px 16px;
  border-bottom: 0.5px solid var(--dsw-alias-border-l2);
}

.dsh-css-preview-left {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  flex: 1;
}

.dsh-css-preview-label {
  flex: none;
  font-size: 12px;
  font-weight: 500;
  color: var(--dsw-alias-label-tertiary);
}

.dsh-css-preview-chrome {
  display: inline-flex;
  align-items: center;
  gap: 8px;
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
  background: var(--dsw-alias-bg-layer-2);
  border: 0.5px solid var(--dsw-alias-border-l2);
  flex: none;
}

.dsh-css-preview-pill {
  pointer-events: none;
  cursor: default;
}

.dsh-css-preview-empty {
  font-size: 12px;
  color: var(--dsw-alias-label-caption, var(--dsw-alias-label-tertiary));
}

.dsh-css-preview-control {
  display: inline-flex;
  flex: none;
  align-items: center;
}

.dsh-css-section-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px 12px;
  padding: 10px 16px;
  border-bottom: 0.5px solid var(--dsw-alias-border-l2);
}

.dsh-css-section-title {
  font-size: 12.5px;
  font-weight: 500;
  line-height: 18px;
  color: var(--dsw-alias-label-secondary);
}

.dsh-css-section-hint {
  font-size: 11.5px;
  line-height: 16px;
  color: var(--dsw-alias-label-tertiary);
}

.dsh-css-item-list {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.dsh-css-item-row {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  padding: 14px 16px;
  transition: background-color 120ms ease, opacity 120ms ease;
}

.dsh-css-item-row + .dsh-css-item-row {
  border-top: 0.5px solid var(--dsw-alias-border-l2);
}

@media (hover: hover) {
  .dsh-css-item-row:hover {
    background: var(--dsw-alias-interactive-bg-hover);
  }
}

.dsh-css-item-row[data-dragging='true'] {
  opacity: 0.45;
}

.dsh-css-item-row[data-drop='before'] {
  box-shadow: inset 0 2px 0 0 var(--dsw-alias-state-business-primary);
}

.dsh-css-item-row[data-drop='after'] {
  box-shadow: inset 0 -2px 0 0 var(--dsw-alias-state-business-primary);
}

.dsh-css-drag-handle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 24px;
  color: var(--dsw-alias-label-caption, var(--dsw-alias-label-tertiary));
  cursor: grab;
  flex: none;
}

@media (hover: hover) {
  .dsh-css-item-row:hover .dsh-css-drag-handle {
    color: var(--dsw-alias-label-secondary);
  }
}

.dsh-css-drag-handle:active {
  cursor: grabbing;
}

.dsh-css-item-badge,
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
  transition: opacity 120ms ease;
}

.dsh-css-item-row[data-enabled='false'] .dsh-css-item-badge,
.dsh-css-item-row[data-enabled='false'] .dsh-css-item-text {
  opacity: 0.52;
}

.dsh-css-item-text,
.dsh-css-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: 1;
  min-width: 0;
  transition: opacity 120ms ease;
}

.dsh-css-item-title,
.dsh-css-setting-label {
  font-size: 13.5px;
  font-weight: 500;
  line-height: 20px;
  color: var(--dsw-alias-label-primary);
}

.dsh-css-setting-label {
  cursor: pointer;
}

.dsh-css-item-desc,
.dsh-css-setting-description {
  margin: 0;
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-tertiary);
  overflow-wrap: anywhere;
}

.dsh-css-item-actions {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 10px;
}

.dsh-css-order-controls {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  flex: none;
}

.dsh-css-order-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border: none;
  border-radius: var(--dsw-radius-sm, 6px);
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  cursor: pointer;
}

@media (hover: hover) {
  .dsh-css-order-btn:enabled:hover {
    background: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-primary);
  }
}

.dsh-css-order-btn:disabled {
  opacity: 0.25;
  cursor: default;
}

.dsh-css-order-btn:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 1px;
}

.dsh-css-switcher-row {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  padding: 14px 16px;
}

.dsh-css-control {
  display: inline-flex;
  flex: none;
  align-items: center;
}

@container (max-width: 440px) {
  .dsh-css-preview-bar,
  .dsh-css-item-row,
  .dsh-css-switcher-row {
    flex-wrap: wrap;
    align-items: flex-start;
  }

  .dsh-css-preview-left {
    flex: 1 1 100%;
  }

  .dsh-css-item-text {
    flex: 1 1 calc(100% - 74px);
  }

  .dsh-css-item-actions {
    width: 100%;
    box-sizing: border-box;
    padding-inline-start: 74px;
    justify-content: flex-end;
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
  .dsh-css-item-row,
  .dsh-css-item-badge,
  .dsh-css-item-text {
    transition: none;
  }
}
`
