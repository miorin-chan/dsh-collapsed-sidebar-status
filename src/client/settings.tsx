import {
  Button,
  IconChevronDownOutlineRegular,
  IconChevronUpOutlineRegular,
  IconDragHandleOutlineRegular,
  IconPanelLeftOutlineRegular,
  IconPinFillRegular,
  IconRefreshOutlineRegular,
  IconSearchOutlineMedium,
  StateDot,
  Switch,
} from '@deepseek-ai/dsh-client-ui-primitives'
import type { StateDotState } from '@deepseek-ai/dsh-client-ui-primitives'
import type { HostObservable, PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import { useRef, useState, useSyncExternalStore } from 'react'
import type { DragEvent, ReactNode } from 'react'
import {
  isDefaultDisplayPreferences,
  type DisplayPreferencesStore,
  type StatusGroup,
} from './display-preferences'
import type { NS } from './labels'
import { PLUGIN_CSS, SETTINGS_CSS } from './styles'
import type { UseSwitcherPreference } from './use-switcher'

type ConfigProps = PropsRuntime<'plugins.bundle.config'> & PropsLocale<typeof NS> & {
  readonly displayPreferences: DisplayPreferencesStore
  readonly useSwitcherPreference: UseSwitcherPreference
  readonly switcherAvailable: HostObservable<boolean>
}

const PREVIEW_SAMPLE_COUNTS: Readonly<Record<StatusGroup, number>> = {
  waiting: 1,
  running: 2,
  completed: 1,
  pinned: 3,
}

const DOT_STATE_BY_GROUP: Readonly<Partial<Record<StatusGroup, StateDotState>>> = {
  waiting: 'warning',
  running: 'ongoing',
  completed: 'done',
}

function GroupBadge({ group, size }: { readonly group: StatusGroup; readonly size: number }): ReactNode {
  const dotState = DOT_STATE_BY_GROUP[group]
  if (dotState !== undefined) {
    return <StateDot state={dotState} size={group === 'running' ? size + 1 : size} />
  }
  return (
    <span className="dsh-css-pin-glyph">
      <IconPinFillRegular size={size} />
    </span>
  )
}

export function StatusSettings({
  view,
  t,
  displayPreferences,
  useSwitcherPreference,
  switcherAvailable,
}: ConfigProps): ReactNode {
  const display = useSyncExternalStore(displayPreferences.subscribe, displayPreferences.getSnapshot)
  const useSwitcher = useSyncExternalStore(useSwitcherPreference.subscribe, useSwitcherPreference.getSnapshot)
  const hasSwitcher = useSyncExternalStore<boolean>(switcherAvailable.subscribe, switcherAvailable.getSnapshot)

  const draggedGroup = useRef<StatusGroup | null>(null)
  const [draggingGroup, setDraggingGroup] = useState<StatusGroup | null>(null)
  const [dropTarget, setDropTarget] = useState<{ readonly group: StatusGroup; readonly edge: 'before' | 'after' } | null>(null)

  if (view !== 'page') return null

  const enabledGroups = display.order.filter(group => display.enabled[group])
  const isDefault = isDefaultDisplayPreferences(display)

  const clearDrag = () => {
    draggedGroup.current = null
    setDraggingGroup(null)
    setDropTarget(null)
  }

  const handleDropOn = (targetGroup: StatusGroup, edge: 'before' | 'after') => {
    const sourceGroup = draggedGroup.current
    clearDrag()
    if (sourceGroup === null || sourceGroup === targetGroup) return
    const fromIndex = display.order.indexOf(sourceGroup)
    const rawTargetIndex = display.order.indexOf(targetGroup)
    if (fromIndex < 0 || rawTargetIndex < 0) return
    let toIndex = edge === 'before' ? rawTargetIndex : rawTargetIndex + 1
    if (fromIndex < toIndex) toIndex -= 1
    displayPreferences.move(fromIndex, toIndex)
  }

  const switcherLabel = t('setting.useSwitcher.label')

  return (
    <div className="dsh-css-settings-root" data-dsh-collapsed-sidebar-status-settings="">
      <style>{PLUGIN_CSS + SETTINGS_CSS}</style>

      <div className="dsh-css-head">
        <h4 className="dsh-css-heading">{t('setting.section.title')}</h4>
      </div>

      <div className="dsh-css-card-panel">
        <div className="dsh-css-preview-bar" data-dsh-css-preview="">
          <div className="dsh-css-preview-left">
            <span className="dsh-css-preview-label">{t('setting.preview.label')}</span>
            <div className="dsh-css-preview-chrome" aria-hidden="true">
              <span className="dsh-css-preview-opener">
                <IconPanelLeftOutlineRegular size={14} />
              </span>
              {enabledGroups.length === 0 ? (
                <span className="dsh-css-preview-empty">{t('setting.preview.empty')}</span>
              ) : (
                <span className="dsh-css-pill dsh-css-preview-pill" data-dsh-css-preview-pill="">
                  {enabledGroups.map(group => (
                    <span key={group} className="dsh-css-chip" data-preview-group={group}>
                      <GroupBadge group={group} size={10} />
                      <span className="dsh-css-count">{PREVIEW_SAMPLE_COUNTS[group]}</span>
                    </span>
                  ))}
                </span>
              )}
            </div>
          </div>
          <div className="dsh-css-preview-control">
            <Button
              variant="outline"
              size="sm"
              data-dsh-css-reset=""
              icon={<IconRefreshOutlineRegular size={13} />}
              disabled={isDefault}
              onClick={() => { displayPreferences.reset() }}
            >
              {t('setting.reset')}
            </Button>
          </div>
        </div>

        <div className="dsh-css-section-header">
          <span className="dsh-css-section-title">{t('setting.section.items')}</span>
          <span className="dsh-css-section-hint">{t('setting.section.hint')}</span>
        </div>

        <div className="dsh-css-item-list" role="list" data-dsh-css-item-list="">
          {display.order.map((group, index) => {
            const enabled = display.enabled[group]
            const title = t(`group.${group}`)
            const desc = t(`item.${group}.desc`)
            const dropEdge = dropTarget?.group === group ? dropTarget.edge : undefined
            return (
              <div
                key={group}
                role="listitem"
                draggable
                className="dsh-css-item-row"
                data-dsh-css-item={group}
                data-enabled={enabled}
                data-dragging={draggingGroup === group || undefined}
                data-drop={dropEdge}
                onDragStart={(event: DragEvent<HTMLDivElement>) => {
                  draggedGroup.current = group
                  setDraggingGroup(group)
                  event.dataTransfer.effectAllowed = 'move'
                  event.dataTransfer.setData('text/plain', group)
                }}
                onDragOver={(event: DragEvent<HTMLDivElement>) => {
                  const source = draggedGroup.current
                  if (source === null || source === group) return
                  event.preventDefault()
                  event.dataTransfer.dropEffect = 'move'
                  const rect = event.currentTarget.getBoundingClientRect()
                  const edge: 'before' | 'after' = event.clientY < rect.top + rect.height / 2 ? 'before' : 'after'
                  setDropTarget(prev => (prev?.group === group && prev.edge === edge ? prev : { group, edge }))
                }}
                onDragLeave={(event: DragEvent<HTMLDivElement>) => {
                  const related = event.relatedTarget as Node | null
                  if (related !== null && event.currentTarget.contains(related)) return
                  setDropTarget(prev => (prev?.group === group ? null : prev))
                }}
                onDrop={(event: DragEvent<HTMLDivElement>) => {
                  event.preventDefault()
                  const rect = event.currentTarget.getBoundingClientRect()
                  const edge: 'before' | 'after' = event.clientY < rect.top + rect.height / 2 ? 'before' : 'after'
                  handleDropOn(group, edge)
                }}
                onDragEnd={clearDrag}
              >
                <span className="dsh-css-drag-handle" aria-hidden="true">
                  <IconDragHandleOutlineRegular size={14} />
                </span>
                <span className="dsh-css-item-badge" aria-hidden="true">
                  <GroupBadge group={group} size={14} />
                </span>
                <span className="dsh-css-item-text">
                  <span className="dsh-css-item-title">{title}</span>
                  <span className="dsh-css-item-desc">{desc}</span>
                </span>
                <span className="dsh-css-item-actions">
                  <span className="dsh-css-order-controls">
                    <button
                      type="button"
                      className="dsh-css-order-btn"
                      data-dsh-css-move-up={group}
                      disabled={index === 0}
                      aria-label={t('setting.moveUp', { name: title })}
                      title={t('setting.moveUp', { name: title })}
                      onClick={() => { displayPreferences.move(index, index - 1) }}
                    >
                      <IconChevronUpOutlineRegular size={14} />
                    </button>
                    <button
                      type="button"
                      className="dsh-css-order-btn"
                      data-dsh-css-move-down={group}
                      disabled={index === display.order.length - 1}
                      aria-label={t('setting.moveDown', { name: title })}
                      title={t('setting.moveDown', { name: title })}
                      onClick={() => { displayPreferences.move(index, index + 1) }}
                    >
                      <IconChevronDownOutlineRegular size={14} />
                    </button>
                  </span>
                  <Switch
                    checked={enabled}
                    onChange={next => { displayPreferences.setEnabled(group, next) }}
                    label={title}
                  />
                </span>
              </div>
            )
          })}
        </div>
      </div>

      {hasSwitcher && (
        <div className="dsh-css-card-panel" data-dsh-css-switcher-setting="">
          <div className="dsh-css-switcher-row">
            <span className="dsh-css-icon" aria-hidden="true">
              <IconSearchOutlineMedium size={16} />
            </span>
            <div className="dsh-css-copy">
              <span
                className="dsh-css-setting-label"
                onClick={() => { useSwitcherPreference.setEnabled(!useSwitcher) }}
              >
                {switcherLabel}
              </span>
              <p className="dsh-css-setting-description">{t('setting.useSwitcher.description')}</p>
            </div>
            <div className="dsh-css-control">
              <Switch
                checked={useSwitcher}
                onChange={next => { useSwitcherPreference.setEnabled(next) }}
                label={switcherLabel}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
