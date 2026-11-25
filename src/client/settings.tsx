import {
  Button,
  IconPanelLeftOutlineRegular,
  IconPinFillRegular,
  IconRefreshOutlineRegular,
  IconSearchOutlineMedium,
  IconTrashOutlineRegular,
  StateDot,
  Switch,
  Tooltip,
} from '@deepseek-ai/dsh-client-ui-primitives'
import type { StateDotState } from '@deepseek-ai/dsh-client-ui-primitives'
import type { HostObservable, PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import { useRef, useState, useSyncExternalStore } from 'react'
import type { DragEvent, KeyboardEvent, ReactNode } from 'react'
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
  const [chipDrop, setChipDrop] = useState<{ readonly group: StatusGroup; readonly edge: 'before' | 'after' } | null>(null)
  const [pillDropOver, setPillDropOver] = useState(false)
  const [trashDropOver, setTrashDropOver] = useState(false)

  if (view !== 'page') return null

  const activeGroups = display.order.filter(group => display.enabled[group])
  const hiddenGroups = display.order.filter(group => !display.enabled[group])
  const isDefault = isDefaultDisplayPreferences(display)

  const clearDrag = () => {
    draggedGroup.current = null
    setDraggingGroup(null)
    setChipDrop(null)
    setPillDropOver(false)
    setTrashDropOver(false)
  }

  const startDrag = (group: StatusGroup) => (event: DragEvent<HTMLElement>) => {
    draggedGroup.current = group
    setDraggingGroup(group)
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', group)
  }

  const handleChipDragOver = (targetGroup: StatusGroup) => (event: DragEvent<HTMLElement>) => {
    const source = draggedGroup.current
    if (source === null || source === targetGroup) return
    event.preventDefault()
    event.stopPropagation()
    event.dataTransfer.dropEffect = 'move'
    const rect = event.currentTarget.getBoundingClientRect()
    const edge: 'before' | 'after' = event.clientX < rect.left + rect.width / 2 ? 'before' : 'after'
    setPillDropOver(false)
    setTrashDropOver(false)
    setChipDrop(prev => (prev?.group === targetGroup && prev.edge === edge ? prev : { group: targetGroup, edge }))
  }

  const handleChipDrop = (targetGroup: StatusGroup) => (event: DragEvent<HTMLElement>) => {
    event.preventDefault()
    event.stopPropagation()
    const source = draggedGroup.current
    const rect = event.currentTarget.getBoundingClientRect()
    const edge: 'before' | 'after' = event.clientX < rect.left + rect.width / 2 ? 'before' : 'after'
    clearDrag()
    if (source === null || source === targetGroup) return
    displayPreferences.place(source, true, targetGroup, edge)
  }

  const handlePillDragOver = (event: DragEvent<HTMLElement>) => {
    const source = draggedGroup.current
    if (source === null) return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    setChipDrop(null)
    setTrashDropOver(false)
    setPillDropOver(true)
  }

  const handlePillDrop = (event: DragEvent<HTMLElement>) => {
    event.preventDefault()
    const source = draggedGroup.current
    clearDrag()
    if (source === null) return
    displayPreferences.place(source, true)
  }

  const handleTrashDragOver = (event: DragEvent<HTMLElement>) => {
    const source = draggedGroup.current
    if (source === null || !display.enabled[source]) return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    setChipDrop(null)
    setPillDropOver(false)
    setTrashDropOver(true)
  }

  const handleTrashDrop = (event: DragEvent<HTMLElement>) => {
    event.preventDefault()
    const source = draggedGroup.current
    clearDrag()
    if (source === null || !display.enabled[source]) return
    displayPreferences.place(source, false)
  }

  const handleActiveChipKeyDown = (group: StatusGroup, activeIndex: number) => (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowLeft' && activeIndex > 0) {
      event.preventDefault()
      const target = activeGroups[activeIndex - 1]
      if (target !== undefined) displayPreferences.place(group, true, target, 'before')
    } else if (event.key === 'ArrowRight' && activeIndex < activeGroups.length - 1) {
      event.preventDefault()
      const target = activeGroups[activeIndex + 1]
      if (target !== undefined) displayPreferences.place(group, true, target, 'after')
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault()
      displayPreferences.place(group, false)
    }
  }

  const draggingActive = draggingGroup !== null && display.enabled[draggingGroup]
  const draggingHidden = draggingGroup !== null && !display.enabled[draggingGroup]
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
            <Tooltip label={t('setting.preview.tooltip')} side="top" delayMs={250} portal>
              <span className="dsh-css-preview-label">{t('setting.preview.label')}</span>
            </Tooltip>
            <div className="dsh-css-preview-chrome">
              <span className="dsh-css-preview-opener" aria-hidden="true">
                <IconPanelLeftOutlineRegular size={14} />
              </span>

              <div
                className="dsh-css-pill dsh-css-preview-dock"
                data-dsh-css-preview-pill=""
                data-empty={activeGroups.length === 0 || undefined}
                data-drag-target={draggingHidden || undefined}
                data-drop-active={pillDropOver || undefined}
                onDragOver={handlePillDragOver}
                onDragLeave={event => {
                  const related = event.relatedTarget as Node | null
                  if (related !== null && event.currentTarget.contains(related)) return
                  setPillDropOver(false)
                }}
                onDrop={handlePillDrop}
              >
                {activeGroups.length === 0 ? (
                  <span className="dsh-css-preview-empty">{t('setting.preview.dropEmpty')}</span>
                ) : (
                  activeGroups.map((group, activeIndex) => {
                    const name = t(`group.${group}`)
                    const desc = t(`item.${group}.desc`)
                    const dropEdge = chipDrop?.group === group ? chipDrop.edge : undefined
                    return (
                      <Tooltip
                        key={group}
                        label={t('setting.chip.activeTooltip', { name, desc })}
                        side="top"
                        delayMs={250}
                        disabled={draggingGroup !== null}
                        portal
                      >
                        <button
                          type="button"
                          draggable
                          className="dsh-css-dock-chip"
                          data-dsh-css-active-chip={group}
                          data-preview-group={group}
                          data-dragging={draggingGroup === group || undefined}
                          data-drop={dropEdge}
                          aria-label={t('setting.chip.activeTooltip', { name, desc })}
                          onDragStart={startDrag(group)}
                          onDragOver={handleChipDragOver(group)}
                          onDragLeave={event => {
                            const related = event.relatedTarget as Node | null
                            if (related !== null && event.currentTarget.contains(related)) return
                            setChipDrop(prev => (prev?.group === group ? null : prev))
                          }}
                          onDrop={handleChipDrop(group)}
                          onDragEnd={clearDrag}
                          onKeyDown={handleActiveChipKeyDown(group, activeIndex)}
                        >
                          <GroupBadge group={group} size={10} />
                          <span className="dsh-css-count">{PREVIEW_SAMPLE_COUNTS[group]}</span>
                        </button>
                      </Tooltip>
                    )
                  })
                )}
              </div>

              <div
                className="dsh-css-trash-zone"
                data-dsh-css-trash=""
                data-drag-target={draggingActive || undefined}
                data-drop-active={trashDropOver || undefined}
                aria-label={t('setting.trash.label')}
                onDragOver={handleTrashDragOver}
                onDragLeave={event => {
                  const related = event.relatedTarget as Node | null
                  if (related !== null && event.currentTarget.contains(related)) return
                  setTrashDropOver(false)
                }}
                onDrop={handleTrashDrop}
              >
                <Tooltip
                  label={t('setting.trash.tooltip')}
                  side="top"
                  delayMs={250}
                  disabled={draggingGroup !== null}
                  portal
                >
                  <span className="dsh-css-trash-icon">
                    <IconTrashOutlineRegular size={13} />
                  </span>
                </Tooltip>
                {hiddenGroups.map(group => {
                  const name = t(`group.${group}`)
                  const desc = t(`item.${group}.desc`)
                  return (
                    <Tooltip
                      key={group}
                      label={t('setting.chip.hiddenTooltip', { name, desc })}
                      side="top"
                      delayMs={250}
                      disabled={draggingGroup !== null}
                      portal
                    >
                      <button
                        type="button"
                        draggable
                        className="dsh-css-hidden-chip"
                        data-dsh-css-hidden-chip={group}
                        data-dragging={draggingGroup === group || undefined}
                        aria-label={t('setting.chip.hiddenTooltip', { name, desc })}
                        onClick={() => { displayPreferences.place(group, true) }}
                        onDragStart={startDrag(group)}
                        onDragEnd={clearDrag}
                      >
                        <GroupBadge group={group} size={10} />
                      </button>
                    </Tooltip>
                  )
                })}
              </div>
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

        {hasSwitcher && (
          <div className="dsh-css-switcher-row" data-dsh-css-switcher-setting="">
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
        )}
      </div>
    </div>
  )
}
