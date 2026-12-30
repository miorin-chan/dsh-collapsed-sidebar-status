export const PILL_CSS = `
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
  -webkit-app-region: no-drag;
  transition: background-color 120ms ease, border-color 120ms ease, color 120ms ease;
}

.dsh-css-pill[data-open='true'] {
  background: var(--dsw-alias-interactive-bg-hover);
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

@media (prefers-reduced-motion: reduce) {
  .dsh-css-pill { transition: none; }
}
`

export const DIALOG_CSS = `
.dsh-css-dialog.dsh-css-dialog {
  flex: none;
  gap: 0;
  width: min(680px, 100%);
  block-size: min(520px, 100%);
  padding: 0;
  --dsh-scrollbar-thumb: var(--dsw-alias-scrollbar-bg-l2);
  --dsh-scrollbar-thumb-hover: var(--dsw-alias-scrollbar-hover-l2);
}

/* Allow the native Modal body to shrink so the list owns vertical overflow. */
.dsh-css-dialog-content,
.dsh-css-dialog-content > :has(> .dsh-css-dialog-body) {
  flex: 1;
  min-block-size: 0;
}

.dsh-css-dialog-body {
  flex: 1;
  min-block-size: 0;
  padding: 8px 16px 16px;
  border-block-start: 0.5px solid var(--dsw-alias-border-l3);
  overflow-y: auto;
  overscroll-behavior: contain;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.dsh-css-dialog-body:focus-visible {
  outline: var(--dsw-focus-ring-width, 1px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: -2px;
}

.dsh-css-dialog > :last-child:not(.dsh-css-dialog-content) {
  padding: 12px 24px 16px;
  border-block-start: 0.5px solid var(--dsw-alias-border-l3);
}

.dsh-css-dialog-count {
  font-size: 12px;
  line-height: 18px;
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-tertiary);
}

.dsh-css-group {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.dsh-css-group + .dsh-css-group {
  margin-top: 6px;
  padding-top: 6px;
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
  border-radius: var(--dsw-radius-md, 9px);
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
  gap: 6px;
  flex: 1;
  min-width: 0;
  box-sizing: border-box;
  padding: 6px 4px;
  border: none;
  border-radius: var(--dsw-radius-md, 9px);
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

.dsh-css-dialog-empty {
  margin: 0;
  padding: 12px 8px;
  font-size: 13px;
  line-height: 20px;
  color: var(--dsw-alias-label-tertiary);
}

@media (max-width: 640px) {
  .dsh-css-dialog.dsh-css-dialog {
    width: 100%;
    block-size: 100%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .dsh-css-unpin-btn { transition: none; }
}
`

export const SETTINGS_CSS = `
.dsh-css-preview-bar {
  justify-content: space-between;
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

@container (max-width: 440px) {
  .dsh-css-preview-left {
    flex: 1 1 100%;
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
