/**
 * Browser half of `dsh-collapsed-sidebar-status`.
 *
 * Mounts in `shell.overlay` (`id: 'dsh-collapsed-sidebar-status'`) and portals a
 * compact native-count badge beside the collapsed sidebar's expand controls across
 * macOS Desktop, narrow drawers, Windows Desktop captions, and the 56 px Web rail.
 * Supports toggling and reordering waiting, running, completed, and pinned session
 * categories in plugin settings, and optional Mod+K switcher integration when
 * `@miorin/dsh-workspace-switcher` is active.
 */
import type { Context } from '@deepseek-ai/cordis'
import type { SessionListState } from '@deepseek-ai/dsh-api-session-controller/client'
import type { WorkspaceSnapshot } from '@deepseek-ai/dsh-api-workspace-controller/client'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import type {} from '@deepseek-ai/dsh-client-ui-layout/client'
import { IconPinFillRegular, StateDot, Tooltip } from '@deepseek-ai/dsh-client-ui-primitives'
import type { StateDotState } from '@deepseek-ai/dsh-client-ui-primitives'
import type {} from '@deepseek-ai/dsh-client-ui-plugin-manager/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type {} from '@deepseek-ai/dsh-client-ui-session/client'
import type { HostObservable, InjectFace, PropsLocale, PropsRuntime, SnapshotSelectorHook } from '@deepseek-ai/dsh-client-ui-slots'
import type {} from '@deepseek-ai/dsh-client-ui-workspace/client'
import type { SessionId } from '@deepseek-ai/dsh-session/types'
import { createElement, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { mainSessionId } from '@miorin/dsh-session-list/catalog'
import { isRelevantFrameMutation, useCollapsedAnchor } from '@miorin/dsh-sidebar-anchors'
import {
  ALL_STATUS_GROUPS,
  createDisplayPreferences,
  DISPLAY_PREFS_STORAGE_KEY,
  isDefaultDisplayPreferences,
  moveStatusGroup,
  normalizeDisplayPreferences,
  placeStatusGroup,
  type DisplayPreferences,
  type StatusGroup,
} from './display-preferences'
import { LABELS, NS } from './labels'
import { StatusPopover } from './popover'
import { StatusSettings } from './settings'
import { resolveWorkspaceName, summarizeSessions, toMillis, type SessionStatusSnapshot } from './status-model'
import { PLUGIN_CSS } from './styles'
import { createSwitcherAvailability, findSwitcherEntry, openSwitcherSessions, SWITCHER_OVERLAY_ID } from './switcher-bridge'
import { createWatchedSource, type WatchedSummary } from './watched-bridge'
import { WatchedGlyph } from './watched-glyph'
import { createUseSwitcherPreference, USE_SWITCHER_STORAGE_KEY } from './use-switcher'

const PACKAGE_NAME = '@miorin/dsh-collapsed-sidebar-status'
const OVERLAY_SLOT = 'shell.overlay'
const CONFIG_SLOT = 'plugins.bundle.config'

interface OverlayInjected {
  readonly openSession: (id: SessionId) => void
  readonly unpinSession: (id: SessionId) => Promise<void>
  readonly openSwitcher: () => boolean
  readonly workspaceT: PropsLocale<'workspace'>['t']
  readonly hooks: {
    readonly displayPreferences: HostObservable<DisplayPreferences>
    readonly switcherAvailable: HostObservable<boolean>
    readonly useSwitcher: HostObservable<boolean>
    readonly watchedSummary: HostObservable<WatchedSummary | undefined>
  }
}

const EMPTY_STATUSES: SessionStatusSnapshot = new Map()
const NOOP_SUBSCRIBE = (): (() => void) => () => {}

/**
 * Stand-in selector hook when `useSessionStatus` is absent from runtime props
 * (or typed out of `GlobalStandardProps` after its owner moved in DSH 0.2.3).
 * Keeps one `useSyncExternalStore` call so hook order never shifts.
 */
function useEmptyStatuses<Selected>(selector: (value: SessionStatusSnapshot) => Selected): Selected {
  useSyncExternalStore(NOOP_SUBSCRIBE, () => EMPTY_STATUSES, () => EMPTY_STATUSES)
  return selector(EMPTY_STATUSES)
}

type OverlayProps = Omit<PropsRuntime<'shell.overlay'>, 'useSessionStatus'> & {
  readonly useSessionStatus?: SnapshotSelectorHook<SessionStatusSnapshot> | undefined
} & PropsLocale<typeof NS> & InjectFace<OverlayInjected>

const DOT_STATE_BY_GROUP: Readonly<Partial<Record<StatusGroup, { readonly dot: StateDotState; readonly dotSize: number }>>> = {
  waiting: { dot: 'warning', dotSize: 10 },
  running: { dot: 'ongoing', dotSize: 11 },
  completed: { dot: 'done', dotSize: 10 },
}

function readableStorage(): Storage | undefined {
  try {
    return window.localStorage
  } catch {
    return undefined
  }
}

function CollapsedStatusOverlay({
  useSessions,
  useSessionStatus,
  useWorkspaces,
  useDisplayPreferences,
  useSwitcherAvailable,
  useUseSwitcher,
  useWatchedSummary,
  openSession,
  unpinSession,
  openSwitcher,
  workspaceT,
  t,
}: OverlayProps): ReactNode {
  const overlayRef = useRef<HTMLSpanElement>(null)
  const pillRef = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)

  const sessions = useSessions((state: SessionListState) => state)
  const selectStatuses: SnapshotSelectorHook<SessionStatusSnapshot> = typeof useSessionStatus === 'function'
    ? useSessionStatus
    : useEmptyStatuses
  const statuses = selectStatuses((state: SessionStatusSnapshot) => state)
  const workspaces = useWorkspaces((state: WorkspaceSnapshot) => state)
  const display: DisplayPreferences = useDisplayPreferences((value: DisplayPreferences) => value)
  const switcherAvailable: boolean = useSwitcherAvailable((value: boolean) => value)
  const useSwitcherPref: boolean = useUseSwitcher((value: boolean) => value)

  const watched = useWatchedSummary((value: WatchedSummary | undefined) => value)
  const watchedIds = watched?.ids

  const defaultWorkspaceName = useMemo(() => {
    const translated = workspaceT('workspace.defaultName')
    return translated !== 'workspace.defaultName' ? translated : ''
  }, [workspaceT])

  const summary = useMemo(
    () => summarizeSessions(sessions, statuses, workspaces, {
      defaultWorkspaceName,
      enabled: display.enabled,
      watchedIds,
    }),
    [sessions, statuses, workspaces, defaultWorkspaceName, display.enabled, watchedIds],
  )

  const currentSessionId = useMemo(() => mainSessionId(sessions?.byId), [sessions])
  const chips = display.order.filter(group => display.enabled[group] && summary.counts[group] > 0)
  const watchedChip = summary.watched.length > 0 ? watched : undefined
  const active = watchedChip !== undefined || chips.length > 0
  const anchor = useCollapsedAnchor(overlayRef, active, {
    order: 20,
    mountAttr: 'data-dsh-collapsed-sidebar-status-mount',
    windowsAttr: 'data-dsh-collapsed-sidebar-status-windows',
    railAttr: 'data-dsh-collapsed-sidebar-status-rail',
  })
  const usingSwitcher = switcherAvailable && useSwitcherPref

  useEffect(() => {
    if (!active || anchor === null || usingSwitcher) {
      setOpen(false)
    }
  }, [active, anchor, usingSwitcher])

  const watchedLabel = watchedChip === undefined ? undefined : t(watchedChip.watchMode ? 'group.watches' : 'group.watched')
  const statusLabels = chips.map(group => t(`count.${group}`, { n: summary.counts[group] }))
  const partsText = (watchedChip === undefined ? statusLabels
    : [t(watchedChip.watchMode ? 'count.watches' : 'count.watched', { n: summary.watched.length }), ...statusLabels]).join(' · ')
  const ariaLabel = partsText !== '' ? t('pill.label', { parts: partsText }) : ''
  const tooltipLabel = partsText !== ''
    ? t(usingSwitcher ? 'pill.tooltipSwitcher' : 'pill.tooltip', { parts: partsText })
    : ''

  const handlePillClick = () => {
    if (usingSwitcher && openSwitcher()) {
      setOpen(false)
      return
    }
    setOpen(prev => !prev)
  }

  return (
    <>
      <span ref={overlayRef} hidden data-dsh-collapsed-sidebar-status-host="" />
      {anchor !== null && active && createPortal(
        <>
          <style>{PLUGIN_CSS}</style>
          <Tooltip
            label={tooltipLabel}
            side={anchor.mode === 'rail' ? 'right' : 'bottom'}
            delayMs={500}
            disabled={open}
            portal
          >
            <button
              ref={pillRef}
              type="button"
              className="dsh-css-pill"
              data-dsh-collapsed-sidebar-status-pill=""
              data-layout={anchor.mode}
              data-open={open || undefined}
              aria-label={ariaLabel}
              aria-expanded={usingSwitcher ? undefined : open}
              aria-haspopup="dialog"
              onClick={handlePillClick}
            >
              {watchedChip !== undefined && (
                <span className="dsh-css-chip" data-status-group="watched">
                  <span className="dsh-css-pin-glyph"><WatchedGlyph watchMode={watchedChip.watchMode} /></span>
                  <span className="dsh-css-count">{summary.watched.length}</span>
                </span>
              )}
              {chips.map(group => {
                const dotSpec = DOT_STATE_BY_GROUP[group]
                return (
                  <span key={group} className="dsh-css-chip" data-status-group={group}>
                    {dotSpec !== undefined ? (
                      <StateDot state={dotSpec.dot} size={dotSpec.dotSize} />
                    ) : (
                      <span className="dsh-css-pin-glyph">
                        <IconPinFillRegular size={11} />
                      </span>
                    )}
                    <span className="dsh-css-count">{summary.counts[group]}</span>
                  </span>
                )
              })}
            </button>
          </Tooltip>
          {open && pillRef.current !== null && (
            <StatusPopover
              anchorEl={pillRef.current}
              mode={anchor.mode}
              summary={summary}
              order={display.order}
              watchedLabel={watchedLabel}
              enabled={display.enabled}
              currentSessionId={currentSessionId}
              t={t}
              workspaceT={workspaceT}
              onOpenSession={openSession}
              onUnpinSession={unpinSession}
              onClose={() => { setOpen(false) }}
            />
          )}
        </>,
        anchor.target,
      )}
    </>
  )
}

export const name = PACKAGE_NAME
export const inject = ['slots', 'locale', 'uiWorkspace']

export function apply(ctx: Context): void {
  const storage = readableStorage()
  const displayPreferences = createDisplayPreferences(storage)
  const useSwitcherPreference = createUseSwitcherPreference(storage)
  const switcherAvailable = createSwitcherAvailability(ctx)
  const watchedSummary = createWatchedSource(ctx)
  const workspaceT = ctx.locale.bind('workspace')

  ctx.effect(() => ctx.locale.register(NS, LABELS), `${NS}: locale`)

  ctx.effect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === USE_SWITCHER_STORAGE_KEY || event.key === null) useSwitcherPreference.sync()
      if (event.key === DISPLAY_PREFS_STORAGE_KEY || event.key === null) displayPreferences.sync()
    }
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('storage', onStorage)
      return () => { window.removeEventListener('storage', onStorage) }
    }
    return () => {}
  }, `${NS}: storage sync`)

  ctx.effect(() => ctx.slots.inject(CONFIG_SLOT, () => ctx.slots.register({
    name: CONFIG_SLOT,
    key: PACKAGE_NAME,
    locale: NS,
  }, (props: PropsRuntime<typeof CONFIG_SLOT> & PropsLocale<typeof NS>) =>
    createElement(StatusSettings, {
      ...props,
      displayPreferences,
      useSwitcherPreference,
      switcherAvailable,
    }))), `${NS}: settings`)

  ctx.effect(() => ctx.slots.inject(OVERLAY_SLOT, () => ctx.slots.register({
    name: OVERLAY_SLOT,
    id: NS,
    locale: NS,
    inject: (): OverlayInjected => ({
      openSession: id => ctx.uiWorkspace.openSession(id),
      unpinSession: id => Promise.resolve(ctx.uiWorkspace.unpinSession(id)),
      openSwitcher: () => openSwitcherSessions(ctx),
      workspaceT,
      hooks: {
        displayPreferences,
        switcherAvailable,
        useSwitcher: useSwitcherPreference,
        watchedSummary,
      },
    }),
  }, CollapsedStatusOverlay)), `${NS}: overlay`)
}

export const __test = {
  ALL_STATUS_GROUPS,
  DISPLAY_PREFS_STORAGE_KEY,
  NS,
  PACKAGE_NAME,
  SWITCHER_OVERLAY_ID,
  USE_SWITCHER_STORAGE_KEY,
  createDisplayPreferences,
  createSwitcherAvailability,
  createUseSwitcherPreference,
  findSwitcherEntry,
  isDefaultDisplayPreferences,
  isRelevantFrameMutation,
  mainSessionId,
  moveStatusGroup,
  normalizeDisplayPreferences,
  openSwitcherSessions,
  placeStatusGroup,
  resolveWorkspaceName,
  StatusPopover,
  summarizeSessions,
  toMillis,
  useCollapsedAnchor,
}
